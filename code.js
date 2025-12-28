// ASO Screenshot Localizer v2 - Figma Plugin
// Screenshot localization with frame cloning

figma.showUI(__html__, { width: 480, height: 700 });

// Collect all text layers from node
function collectTextNodes(node) {
  var textNodes = [];
  
  function traverse(n) {
    if (n.type === 'TEXT') {
      textNodes.push(n);
    }
    if ('children' in n) {
      for (var i = 0; i < n.children.length; i++) {
        traverse(n.children[i]);
      }
    }
  }
  
  traverse(node);
  return textNodes;
}

// Get unique fonts
function collectFonts(textNodes) {
  var fonts = [];
  var seen = {};
  
  for (var i = 0; i < textNodes.length; i++) {
    var node = textNodes[i];
    var fontName = node.fontName;
    
    if (fontName !== figma.mixed) {
      var key = fontName.family + '|' + fontName.style;
      if (!seen[key]) {
        seen[key] = true;
        fonts.push(fontName);
      }
    } else {
      // Mixed fonts
      var len = node.characters.length;
      for (var j = 0; j < len; j++) {
        var font = node.getRangeFontName(j, j + 1);
        if (font !== figma.mixed) {
          var k = font.family + '|' + font.style;
          if (!seen[k]) {
            seen[k] = true;
            fonts.push(font);
          }
        }
      }
    }
  }
  
  return fonts;
}

// Load fonts
async function loadFonts(fonts) {
  for (var i = 0; i < fonts.length; i++) {
    await figma.loadFontAsync(fonts[i]);
  }
}

// Find corresponding text node in clone by path
function findTextNodeByPath(clone, originalNode, originalRoot) {
  // Build path from original node to root
  var path = [];
  var current = originalNode;
  
  while (current && current.id !== originalRoot.id) {
    var parent = current.parent;
    if (parent && 'children' in parent) {
      for (var i = 0; i < parent.children.length; i++) {
        if (parent.children[i].id === current.id) {
          path.unshift(i);
          break;
        }
      }
    }
    current = parent;
  }
  
  // Navigate path in clone
  var node = clone;
  for (var j = 0; j < path.length; j++) {
    if (node && 'children' in node && node.children[path[j]]) {
      node = node.children[path[j]];
    } else {
      return null;
    }
  }
  
  return node && node.type === 'TEXT' ? node : null;
}

// RTL languages (right-to-left)
var RTL_LANGUAGES = ['ar', 'he'];

function isRTL(langCode) {
  return RTL_LANGUAGES.indexOf(langCode) !== -1;
}

// Handle messages from UI
figma.ui.onmessage = async function(msg) {
  console.log('Plugin received:', msg.type);
  
  if (msg.type === 'scan') {
    var selection = figma.currentPage.selection;
    
    if (selection.length === 0) {
      figma.ui.postMessage({ type: 'scan-result', frames: [], error: 'Select frames with screenshots' });
      figma.notify('⚠️ Select frames first', { error: true });
      return;
    }
    
    var frames = [];
    
    for (var i = 0; i < selection.length; i++) {
      var node = selection[i];
      if (node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'INSTANCE' || node.type === 'GROUP') {
        var textNodes = collectTextNodes(node);
        var texts = [];
        
        for (var j = 0; j < textNodes.length; j++) {
          var tn = textNodes[j];
          texts.push({
            id: tn.id,
            name: tn.name,
            text: tn.characters
          });
        }
        
        frames.push({
          id: node.id,
          name: node.name,
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          texts: texts
        });
      }
    }
    
    figma.ui.postMessage({ type: 'scan-result', frames: frames });
    
    if (frames.length > 0) {
      var totalTexts = 0;
      for (var k = 0; k < frames.length; k++) {
        totalTexts += frames[k].texts.length;
      }
      figma.notify('✅ Found ' + frames.length + ' frames, ' + totalTexts + ' texts');
    } else {
      figma.notify('⚠️ Frames contain no text', { error: true });
    }
  }
  
  if (msg.type === 'create-localized') {
    // msg.frames - original frames
    // msg.translations - { langCode: { frameId: { textId: translatedText } } }
    // msg.languages - [{ code, name }]

    try {
      var createdCount = 0;
      var languages = msg.languages;
      var translations = msg.translations;

      for (var li = 0; li < languages.length; li++) {
        var lang = languages[li];
        var langTranslations = translations[lang.code];

        if (!langTranslations) continue;

        for (var fi = 0; fi < msg.frames.length; fi++) {
          var frameInfo = msg.frames[fi];
          var frameTranslations = langTranslations[frameInfo.id];

          if (!frameTranslations) continue;

          // Find original frame
          var originalFrame = figma.getNodeById(frameInfo.id);
          if (!originalFrame) continue;

          // Collect and load fonts
          var textNodes = collectTextNodes(originalFrame);
          var fonts = collectFonts(textNodes);
          await loadFonts(fonts);

          // Clone frame
          var clone = originalFrame.clone();

          // Position below original with 160px gap
          clone.x = originalFrame.x;
          clone.y = originalFrame.y + (originalFrame.height + 160) * (li + 1);

          // Rename
          clone.name = originalFrame.name + ' [' + lang.code.toUpperCase() + ']';

          // Replace texts
          for (var ti = 0; ti < textNodes.length; ti++) {
            var originalTextNode = textNodes[ti];
            var newText = frameTranslations[originalTextNode.id];

            if (newText) {
              // Find corresponding node in clone
              var cloneTextNode = findTextNodeByPath(clone, originalTextNode, originalFrame);

              if (cloneTextNode) {
                // Save styles before changing text
                var savedFills = cloneTextNode.fills;
                var savedFillStyleId = cloneTextNode.fillStyleId;
                var savedTextStyleId = cloneTextNode.textStyleId;

                // Change text
                cloneTextNode.characters = newText;

                // Restore styles (fills includes gradients)
                if (savedFillStyleId && savedFillStyleId !== figma.mixed) {
                  cloneTextNode.fillStyleId = savedFillStyleId;
                } else if (savedFills && savedFills !== figma.mixed) {
                  cloneTextNode.fills = savedFills;
                }

                if (savedTextStyleId && savedTextStyleId !== figma.mixed) {
                  cloneTextNode.textStyleId = savedTextStyleId;
                }

                // For RTL languages change alignment to right
                if (isRTL(lang.code)) {
                  cloneTextNode.textAlignHorizontal = 'RIGHT';
                }
              }
            }
          }
          
          createdCount++;
        }
      }
      
      figma.ui.postMessage({ type: 'create-result', success: true, count: createdCount });
      figma.notify('✅ Created ' + createdCount + ' localized frames');

    } catch (error) {
      console.error('Error:', error);
      figma.ui.postMessage({ type: 'create-result', success: false, error: error.message });
      figma.notify('❌ Error: ' + error.message, { error: true });
    }
  }
  
  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
