// ASO Screenshot Localizer v2 - Figma Plugin
// Локализация скриншотов с созданием копий фреймов

figma.showUI(__html__, { width: 480, height: 700 });

// Собираем все текстовые слои из ноды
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

// Получаем уникальные шрифты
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
      // Смешанные шрифты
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

// Загружаем шрифты
async function loadFonts(fonts) {
  for (var i = 0; i < fonts.length; i++) {
    await figma.loadFontAsync(fonts[i]);
  }
}

// Находим соответствующую текстовую ноду в клоне по пути
function findTextNodeByPath(clone, originalNode, originalRoot) {
  // Строим путь от оригинальной ноды до корня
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
  
  // Идём по пути в клоне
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

// RTL языки (справа налево)
var RTL_LANGUAGES = ['ar', 'he'];

function isRTL(langCode) {
  return RTL_LANGUAGES.indexOf(langCode) !== -1;
}

// Обработка сообщений от UI
figma.ui.onmessage = async function(msg) {
  console.log('Plugin received:', msg.type);
  
  if (msg.type === 'scan') {
    var selection = figma.currentPage.selection;
    
    if (selection.length === 0) {
      figma.ui.postMessage({ type: 'scan-result', frames: [], error: 'Выдели фреймы со скриншотами' });
      figma.notify('⚠️ Сначала выдели фреймы', { error: true });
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
      figma.notify('✅ Найдено ' + frames.length + ' фреймов, ' + totalTexts + ' текстов');
    } else {
      figma.notify('⚠️ Фреймы не содержат текста', { error: true });
    }
  }
  
  if (msg.type === 'create-localized') {
    // msg.frames - оригинальные фреймы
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
          
          // Находим оригинальный фрейм
          var originalFrame = figma.getNodeById(frameInfo.id);
          if (!originalFrame) continue;
          
          // Собираем шрифты и загружаем
          var textNodes = collectTextNodes(originalFrame);
          var fonts = collectFonts(textNodes);
          await loadFonts(fonts);
          
          // Клонируем фрейм
          var clone = originalFrame.clone();
          
          // Позиционируем: снизу от оригинала, с отступом 160px
          clone.x = originalFrame.x;
          clone.y = originalFrame.y + (originalFrame.height + 160) * (li + 1);
          
          // Переименовываем
          clone.name = originalFrame.name + ' [' + lang.code.toUpperCase() + ']';
          
          // Заменяем тексты
          for (var ti = 0; ti < textNodes.length; ti++) {
            var originalTextNode = textNodes[ti];
            var newText = frameTranslations[originalTextNode.id];

            if (newText) {
              // Находим соответствующую ноду в клоне
              var cloneTextNode = findTextNodeByPath(clone, originalTextNode, originalFrame);

              if (cloneTextNode) {
                // Сохраняем стили перед изменением текста
                var savedFills = cloneTextNode.fills;
                var savedFillStyleId = cloneTextNode.fillStyleId;
                var savedTextStyleId = cloneTextNode.textStyleId;

                // Меняем текст
                cloneTextNode.characters = newText;

                // Восстанавливаем стили (fills включает градиенты)
                if (savedFillStyleId && savedFillStyleId !== figma.mixed) {
                  cloneTextNode.fillStyleId = savedFillStyleId;
                } else if (savedFills && savedFills !== figma.mixed) {
                  cloneTextNode.fills = savedFills;
                }

                if (savedTextStyleId && savedTextStyleId !== figma.mixed) {
                  cloneTextNode.textStyleId = savedTextStyleId;
                }

                // Для RTL языков меняем выравнивание на правое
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
      figma.notify('✅ Создано ' + createdCount + ' локализованных фреймов');
      
    } catch (error) {
      console.error('Error:', error);
      figma.ui.postMessage({ type: 'create-result', success: false, error: error.message });
      figma.notify('❌ Ошибка: ' + error.message, { error: true });
    }
  }
  
  if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};
