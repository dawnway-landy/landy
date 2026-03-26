export const INJECTED_SCRIPT = `
<script id="landy-editor-script">
  let selectedEl = null;
  let isSimulated = false;
  let undoStack = [];
  let redoStack = [];

  const style = document.createElement('style');
  style.id = 'landy-editor-style';
  style.textContent = \`
    .landy-highlight { outline: 2px dashed #3b82f6 !important; cursor: pointer !important; }
    .landy-selected { outline: 3px solid #ef4444 !important; z-index: 1000; position: relative; box-shadow: 0 0 0 100vh rgba(0,0,0,0.1); }
  \`;
  document.head.appendChild(style);

  const rgbToHex = (rgb) => {
    if (!rgb || rgb === 'rgba(0, 0, 0, 0)' || rgb === 'transparent') return 'transparent';
    const match = rgb.match(/^rgba?\\(\\s*(\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)/i);
    if (!match) return rgb;
    const r = parseInt(match[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(match[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(match[3], 10).toString(16).padStart(2, '0');
    return '#' + r + g + b;
  };

  const hexToRgbString = (hex) => {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return '';
    const value = hex.replace('#', '');
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return \`rgb(\${r}, \${g}, \${b})\`;
  };

  const lightenHex = (hex, ratio) => {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
    const safeRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    const value = hex.replace('#', '');
    const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
    const mixed = channels.map((channel) => Math.round(channel + (255 - channel) * safeRatio));
    return '#' + mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const darkenHex = (hex, ratio) => {
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return hex;
    const safeRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    const value = hex.replace('#', '');
    const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
    const mixed = channels.map((channel) => Math.round(channel * (1 - safeRatio)));
    return '#' + mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase();
  };

  const escapeRegExp = (value) => value.replace(/[.*+?^()|[\\]\\\\]/g, '\\\\$&');
  const containsThemeVar = (value) => typeof value === 'string' && /var\\(--[a-z0-9-]+\\)/i.test(value);
  const classMatches = (el, pattern) => {
    const className = typeof el.className === 'string'
      ? el.className
      : (el.getAttribute && el.getAttribute('class')) || '';
    return pattern.test(className);
  };

  const themeTokenForValue = (theme, value) => {
    if (!value) return '';
    const normalized = rgbToHex(value)?.toUpperCase();
    if (!normalized) return '';
    if (theme?.primary && normalized === theme.primary.toUpperCase()) return 'var(--primary-color)';
    if (theme?.secondary && normalized === theme.secondary.toUpperCase()) return 'var(--secondary-color)';
    if (theme?.tertiary && normalized === theme.tertiary.toUpperCase()) return 'var(--tertiary-color)';
    return '';
  };

  const replaceColorLiteralWithToken = (text, theme) => {
    if (!text) return text;
    let next = text;
    const mappings = [
      [theme?.primary, 'var(--primary-color)'],
      [theme?.secondary, 'var(--secondary-color)'],
      [theme?.tertiary, 'var(--tertiary-color)'],
    ].filter(([from, token]) => from && token);

    mappings.forEach(([from, token]) => {
      const normalized = from.toUpperCase();
      const fromRgb = hexToRgbString(normalized);
      next = next.replace(new RegExp(escapeRegExp(normalized), 'gi'), token);
      if (fromRgb) {
        next = next.replace(new RegExp(escapeRegExp(fromRgb), 'gi'), token);
      }
    });

    return next
      .replace(/--primary-color\\s*:\\s*var\\(--primary-color\\)\\s*;/gi, '--primary-color: ' + theme.primary + ';')
      .replace(/--secondary-color\\s*:\\s*var\\(--secondary-color\\)\\s*;/gi, '--secondary-color: ' + theme.secondary + ';')
      .replace(/--tertiary-color\\s*:\\s*var\\(--tertiary-color\\)\\s*;/gi, '--tertiary-color: ' + theme.tertiary + ';');
  };

  const cleanupVariableDrivenStyles = () => {
    document.querySelectorAll('*').forEach((el) => {
      if (classMatches(el, /(?:^|\\s)text-\\[var\\(--[a-z0-9-]+\\)\\]/i)) {
        if (el.style.color && !containsThemeVar(el.style.color)) {
          el.style.removeProperty('color');
        }
        if (el.style.webkitTextFillColor && !containsThemeVar(el.style.webkitTextFillColor)) {
          el.style.removeProperty('-webkit-text-fill-color');
        }
        el.querySelectorAll('svg').forEach((svg) => {
          if (svg.style.color && !containsThemeVar(svg.style.color)) {
            svg.style.removeProperty('color');
          }
        });
      }

      if (classMatches(el, /(?:^|\\s)bg-\\[var\\(--[a-z0-9-]+\\)\\]/i)) {
        if (el.style.backgroundColor && !containsThemeVar(el.style.backgroundColor)) {
          el.style.removeProperty('background-color');
        }
      }

      if (classMatches(el, /(?:^|\\s)border-\\[var\\(--[a-z0-9-]+\\)\\]/i)) {
        if (el.style.borderColor && !containsThemeVar(el.style.borderColor)) {
          el.style.removeProperty('border-color');
        }
      }
    });
  };

  const bootstrapThemeBindings = (theme) => {
    document.querySelectorAll('*').forEach((el) => {
      const colorToken = themeTokenForValue(theme, el.style.color);
      if (colorToken) el.style.color = colorToken;

      const textFillToken = themeTokenForValue(theme, el.style.webkitTextFillColor);
      if (textFillToken) el.style.webkitTextFillColor = textFillToken;

      const backgroundToken = themeTokenForValue(theme, el.style.backgroundColor);
      if (backgroundToken) el.style.backgroundColor = backgroundToken;

      const borderToken = themeTokenForValue(theme, el.style.borderColor);
      if (borderToken) el.style.borderColor = borderToken;

      if (el.style.backgroundImage) {
        const nextBackgroundImage = replaceColorLiteralWithToken(el.style.backgroundImage, theme);
        if (nextBackgroundImage !== el.style.backgroundImage) {
          el.style.backgroundImage = nextBackgroundImage;
        }
      }
    });

    document.querySelectorAll('style').forEach((node) => {
      if (!node.textContent) return;
      if (node.id === 'landy-theme-vars' || node.id === 'landy-editor-style') return;

      const nextCss = replaceColorLiteralWithToken(node.textContent, theme);
      if (nextCss !== node.textContent) {
        node.textContent = nextCss;
      }
    });

    cleanupVariableDrivenStyles();
  };

  const updateThemeStyleTag = (theme) => {
    const styleTag = document.getElementById('landy-theme-vars');
    if (!styleTag) return;
    const primaryLight = lightenHex(theme.primary, 0.72);
    const primaryDark = darkenHex(theme.primary, 0.38);
    const secondaryDark = darkenHex(theme.secondary, 0.14);

    styleTag.textContent =
      ':root {' +
      '\\n  --primary-color: ' + theme.primary + ' !important;' +
      '\\n  --secondary-color: ' + theme.secondary + ' !important;' +
      '\\n  --tertiary-color: ' + theme.tertiary + ' !important;' +
      '\\n  --primary-light: ' + primaryLight + ' !important;' +
      '\\n  --primary-dark: ' + primaryDark + ' !important;' +
      '\\n  --secondary-dark: ' + secondaryDark + ' !important;' +
      '\\n}';

    document.querySelectorAll('style').forEach((node) => {
      if (node.id === 'landy-theme-vars' || !node.textContent) return;

      let nextCss = node.textContent;
      nextCss = nextCss.replace(/--primary-color\\s*:\\s*[^;}{]+;/gi, '--primary-color: ' + theme.primary + ';');
      nextCss = nextCss.replace(/--secondary-color\\s*:\\s*[^;}{]+;/gi, '--secondary-color: ' + theme.secondary + ';');
      nextCss = nextCss.replace(/--tertiary-color\\s*:\\s*[^;}{]+;/gi, '--tertiary-color: ' + theme.tertiary + ';');
      nextCss = nextCss.replace(/--primary-light\\s*:\\s*[^;}{]+;/gi, '--primary-light: ' + primaryLight + ';');
      nextCss = nextCss.replace(/--primary-dark\\s*:\\s*[^;}{]+;/gi, '--primary-dark: ' + primaryDark + ';');
      nextCss = nextCss.replace(/--secondary-dark\\s*:\\s*[^;}{]+;/gi, '--secondary-dark: ' + secondaryDark + ';');

      if (nextCss !== node.textContent) {
        node.textContent = nextCss;
      }
    });
  };

  const applyThemeFallback = (oldTheme, newTheme) => {
    const mappings = [
      [oldTheme?.primary, newTheme?.primary],
      [oldTheme?.secondary, newTheme?.secondary],
      [oldTheme?.tertiary, newTheme?.tertiary],
    ].filter(([from, to]) => from && to && from !== to);

    if (!mappings.length) return;

    document.querySelectorAll('*').forEach((el) => {
      mappings.forEach(([from, to]) => {
        const normalizedFrom = from.toUpperCase();
        const normalizedTo = to.toUpperCase();
        const inlineColor = el.style.color || '';
        const inlineTextFill = el.style.webkitTextFillColor || '';
        const inlineBackgroundColor = el.style.backgroundColor || '';
        const inlineBorderColor = el.style.borderColor || '';
        const inlineBackgroundImage = el.style.backgroundImage || '';

        if (inlineColor && !containsThemeVar(inlineColor) && rgbToHex(inlineColor)?.toUpperCase() === normalizedFrom) {
          el.style.color = normalizedTo;
        }

        const svgRoot = el.tagName?.toLowerCase?.() === 'svg' ? el : el.closest?.('svg');
        if (svgRoot && svgRoot.style.color && !containsThemeVar(svgRoot.style.color) && rgbToHex(svgRoot.style.color)?.toUpperCase() === normalizedFrom) {
          svgRoot.style.color = normalizedTo;
        }

        if (inlineTextFill && !containsThemeVar(inlineTextFill) && rgbToHex(inlineTextFill)?.toUpperCase() === normalizedFrom) {
          el.style.webkitTextFillColor = normalizedTo;
        }

        if (inlineBackgroundColor && !containsThemeVar(inlineBackgroundColor) && rgbToHex(inlineBackgroundColor)?.toUpperCase() === normalizedFrom) {
          el.style.backgroundColor = normalizedTo;
        }

        if (inlineBorderColor && !containsThemeVar(inlineBorderColor) && rgbToHex(inlineBorderColor)?.toUpperCase() === normalizedFrom) {
          el.style.borderColor = normalizedTo;
        }

        if (inlineBackgroundImage && inlineBackgroundImage !== 'none') {
          let nextBackgroundImage = inlineBackgroundImage;
          const fromRgb = hexToRgbString(normalizedFrom);
          const toRgb = hexToRgbString(normalizedTo);

          nextBackgroundImage = nextBackgroundImage.replace(new RegExp(escapeRegExp(normalizedFrom), 'gi'), normalizedTo);
          if (fromRgb && toRgb) {
            nextBackgroundImage = nextBackgroundImage.replace(new RegExp(escapeRegExp(fromRgb), 'gi'), toRgb);
          }

          if (nextBackgroundImage !== inlineBackgroundImage) {
            el.style.backgroundImage = nextBackgroundImage;
          }
        }
      });
    });
  };

  const syncThemeDeclarations = (theme) => {
    const { primary, secondary, tertiary } = theme || {};
    if (primary) document.documentElement.style.setProperty('--primary-color', primary, 'important');
    if (secondary) document.documentElement.style.setProperty('--secondary-color', secondary, 'important');
    if (tertiary) document.documentElement.style.setProperty('--tertiary-color', tertiary, 'important');
    updateThemeStyleTag({ primary, secondary, tertiary });
    bootstrapThemeBindings({ primary, secondary, tertiary });
    cleanupVariableDrivenStyles();
  };

  const readInitialTheme = () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const readVar = (name) => {
      const value = rootStyle.getPropertyValue(name).trim();
      return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : '';
    };

    const primary = readVar('--primary-color');
    const secondary = readVar('--secondary-color');
    const tertiary = readVar('--tertiary-color');

    if (primary && secondary && tertiary) {
      syncThemeDeclarations({ primary, secondary, tertiary });
    }
  };

  cleanupVariableDrivenStyles();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', readInitialTheme, { once: true });
  } else {
    readInitialTheme();
  }

  window.addEventListener('load', readInitialTheme, { once: true });

  document.addEventListener('mouseover', (e) => {
    e.stopPropagation();
    if (selectedEl !== e.target && !e.target.classList.contains('landy-selected')) {
      e.target.classList.add('landy-highlight');
    }
  }, true);

  document.addEventListener('mouseout', (e) => {
    e.stopPropagation();
    e.target.classList.remove('landy-highlight');
  }, true);

  document.addEventListener('click', (e) => {
    if (isSimulated) return;

    e.preventDefault();
    e.stopPropagation();

    if (selectedEl) {
      selectedEl.classList.remove('landy-selected');
    }
    document.querySelectorAll('.landy-selected').forEach((el) => el.classList.remove('landy-selected'));

    selectedEl = e.target;
    selectedEl.classList.add('landy-selected');
    selectedEl.classList.remove('landy-highlight');

    let id = selectedEl.getAttribute('data-edit-id');
    if (!id) {
      id = 'el-' + Math.random().toString(36).substr(2, 9);
      selectedEl.setAttribute('data-edit-id', id);
    }

    const computed = window.getComputedStyle(selectedEl);
    let bgImageUrl = '';
    if (computed.backgroundImage && computed.backgroundImage !== 'none') {
      const urlMatch = computed.backgroundImage.match(/url\\(['"]?(.*?)['"]?\\)/);
      if (urlMatch && urlMatch[1]) {
        bgImageUrl = urlMatch[1];
      }
    }

    window.parent.postMessage({
      type: 'SELECTED',
      payload: {
        id,
        tagName: selectedEl.tagName,
        innerText: selectedEl.innerText,
        src: selectedEl.getAttribute('src'),
        alt: selectedEl.getAttribute('alt'),
        href: selectedEl.getAttribute('href'),
        target: selectedEl.getAttribute('target'),
        placeholder: selectedEl.getAttribute('placeholder'),
        inputType: selectedEl.getAttribute('type'),
        action: selectedEl.getAttribute('action'),
        method: selectedEl.getAttribute('method'),
        autoplay: selectedEl.hasAttribute('autoplay'),
        muted: selectedEl.hasAttribute('muted'),
        loop: selectedEl.hasAttribute('loop'),
        controls: selectedEl.hasAttribute('controls'),
        onclick: selectedEl.getAttribute('onclick'),
        hasParent: !!selectedEl.parentElement && selectedEl.parentElement !== document.body,
        styles: {
          color: rgbToHex(computed.color),
          backgroundColor: rgbToHex(computed.backgroundColor),
          backgroundImage: bgImageUrl,
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
          lineHeight: computed.lineHeight,
          padding: computed.padding,
          margin: computed.margin,
          width: computed.width,
          height: computed.height,
          display: computed.display,
          textAlign: computed.textAlign,
          borderRadius: computed.borderRadius,
          borderColor: rgbToHex(computed.borderColor),
          backgroundClip: computed.backgroundClip,
          webkitTextFillColor: rgbToHex(computed.webkitTextFillColor || computed.color)
        }
      }
    }, '*');

    const target = e.target;
    const text = (target.innerText || '').toLowerCase();
    const isClose = target.tagName === 'BUTTON' || target.closest('button') || text.includes('?리기') || text.includes('close');
    const isLightboxBg = target.id.toLowerCase().includes('lightbox') || String(target.className || '').toLowerCase().includes('lightbox');

    if (isClose || isLightboxBg) {
      let el = target.tagName === 'BUTTON' ? target : target.closest('button');
      if (!el) el = target;

      isSimulated = true;

      let originalType = null;
      if (el.tagName === 'BUTTON') {
        originalType = el.getAttribute('type');
        el.setAttribute('type', 'button');
      }

      try { el.click(); } catch (err) {}

      if (el.tagName === 'BUTTON') {
        if (originalType !== null) el.setAttribute('type', originalType);
        else el.removeAttribute('type');
      }

      isSimulated = false;
    }
  }, true);

  window.selectParent = function(id) {
    const el = document.querySelector(\`[data-edit-id="\${id}"]\`);
    if (el && el.parentElement && el.parentElement !== document.body) {
      el.parentElement.click();
    }
  };

  function saveState() {
    const highlights = document.querySelectorAll('.landy-highlight, .landy-selected');
    const classes = [];
    highlights.forEach((el) => {
      classes.push({ el, hl: el.classList.contains('landy-highlight'), sel: el.classList.contains('landy-selected') });
      el.classList.remove('landy-highlight', 'landy-selected');
    });

    undoStack.push(document.body.innerHTML);
    if (undoStack.length > 50) undoStack.shift();
    redoStack = [];

    classes.forEach(({ el, hl, sel }) => {
      if (hl) el.classList.add('landy-highlight');
      if (sel) el.classList.add('landy-selected');
    });

    window.parent.postMessage({ type: 'HISTORY_CHANGED', payload: { canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 } }, '*');
    window.parent.postMessage({ type: 'UNSAVED_CHANGES' }, '*');
  }

  window.addEventListener('message', (e) => {
    const { type, payload } = e.data;

    if (type === 'GET_THEME') {
      const rootStyle = getComputedStyle(document.documentElement);
      const getVar = (name) => rootStyle.getPropertyValue(name).trim() || '';
      window.parent.postMessage({
        type: 'THEME_RESPONSE',
        payload: {
          primary: getVar('--primary-color'),
          secondary: getVar('--secondary-color'),
          tertiary: getVar('--tertiary-color')
        }
      }, '*');
    }

    if (type === 'UPDATE_THEME') {
      saveState();
      const { primary, secondary, tertiary, previousTheme } = payload;
      syncThemeDeclarations({ primary, secondary, tertiary });
      applyThemeFallback(previousTheme || {}, { primary, secondary, tertiary });
      cleanupVariableDrivenStyles();
    }

    if (type === 'SYNC_THEME') {
      const { primary, secondary, tertiary } = payload || {};
      syncThemeDeclarations({ primary, secondary, tertiary });
    }

    if (type === 'DUPLICATE_ELEMENT') {
      saveState();
      const el = document.querySelector(\`[data-edit-id="\${payload.id}"]\`);
      if (el) {
        const clone = el.cloneNode(true);
        clone.removeAttribute('data-edit-id');
        clone.classList.remove('landy-highlight', 'landy-selected');
        if (el.parentNode) {
          el.parentNode.insertBefore(clone, el.nextSibling);
        }
      }
    }

    if (type === 'DELETE_ELEMENT') {
      saveState();
      const el = document.querySelector(\`[data-edit-id="\${payload.id}"]\`);
      if (el) {
        el.remove();
        selectedEl = null;
        window.parent.postMessage({ type: 'SELECTED', payload: null }, '*');
      }
    }

    if (type === 'MOVE_ELEMENT') {
      saveState();
      const el = document.querySelector(\`[data-edit-id="\${payload.id}"]\`);
      if (el && el.parentNode) {
        if (payload.direction === 'up' && el.previousElementSibling) {
          el.parentNode.insertBefore(el, el.previousElementSibling);
        } else if (payload.direction === 'down' && el.nextElementSibling) {
          el.parentNode.insertBefore(el, el.nextElementSibling.nextElementSibling);
        }
      }
    }

    if (type === 'UPDATE_STYLE') {
      saveState();
      const { id, styleName, value } = payload;
      const el = document.querySelector(\`[data-edit-id="\${id}"]\`);
      if (!el) return;

      if (styleName === 'backgroundImage') {
        el.style.backgroundImage = value ? \`url('\${value}')\` : 'none';
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        return;
      }

      if (styleName === 'color') {
        const computed = window.getComputedStyle(el);
        el.style.color = value;
        el.style.webkitTextFillColor = value;

        const svgRoot = el.tagName.toLowerCase() === 'svg' ? el : el.closest('svg');
        if (svgRoot) {
          svgRoot.style.color = value;
          svgRoot.querySelectorAll('[stroke="currentColor"]').forEach((node) => {
            node.style.stroke = 'currentColor';
          });
          svgRoot.querySelectorAll('[fill="currentColor"]').forEach((node) => {
            node.style.fill = 'currentColor';
          });
        }

        const isGradientText = computed.backgroundClip === 'text'
          || computed.webkitBackgroundClip === 'text'
          || computed.color === 'rgba(0, 0, 0, 0)'
          || computed.webkitTextFillColor === 'rgba(0, 0, 0, 0)';

        if (isGradientText) {
          el.style.backgroundImage = 'none';
          el.style.backgroundClip = 'border-box';
          el.style.webkitBackgroundClip = 'border-box';
        }
        return;
      }

      el.style[styleName] = value;
    }

    if (type === 'UPDATE_TEXT') {
      saveState();
      const el = document.querySelector(\`[data-edit-id="\${payload.id}"]\`);
      if (el) el.innerHTML = payload.text;
    }

    if (type === 'UPDATE_ATTRIBUTE') {
      saveState();
      const el = document.querySelector(\`[data-edit-id="\${payload.id}"]\`);
      if (el) {
        if (payload.value === null || payload.value === false) {
          el.removeAttribute(payload.attr);
        } else {
          el.setAttribute(payload.attr, typeof payload.value === 'boolean' ? '' : payload.value);
        }
      }
    }

    if (type === 'UNDO') {
      if (undoStack.length > 0) {
        redoStack.push(document.body.innerHTML);
        document.body.innerHTML = undoStack.pop();
        selectedEl = null;
        window.parent.postMessage({ type: 'SELECTED', payload: null }, '*');
        window.parent.postMessage({ type: 'HISTORY_CHANGED', payload: { canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 } }, '*');
      }
    }

    if (type === 'REDO') {
      if (redoStack.length > 0) {
        undoStack.push(document.body.innerHTML);
        document.body.innerHTML = redoStack.pop();
        selectedEl = null;
        window.parent.postMessage({ type: 'SELECTED', payload: null }, '*');
        window.parent.postMessage({ type: 'HISTORY_CHANGED', payload: { canUndo: undoStack.length > 0, canRedo: redoStack.length > 0 } }, '*');
      }
    }

    if (type === 'REQUEST_HTML') {
      document.querySelectorAll('.landy-highlight, .landy-selected').forEach((el) => {
        el.classList.remove('landy-highlight', 'landy-selected');
      });
      window.parent.postMessage({
        type: 'HTML_RESPONSE',
        payload: document.documentElement.outerHTML
      }, '*');
    }

    if (type === 'SELECT_PARENT' && window.selectParent) {
      window.selectParent(payload.id);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('div').forEach((el) => {
        const computed = window.getComputedStyle(el);
        if (computed.position === 'fixed' && parseInt(computed.zIndex || '0', 10) >= 40) {
          el.style.display = 'none';
          el.classList.add('hidden');
        }
      });
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        window.postMessage({ type: 'REDO' }, '*');
      } else {
        window.postMessage({ type: 'UNDO' }, '*');
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      window.parent.postMessage({ type: 'REQUEST_SAVE' }, '*');
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
      if (selectedEl && selectedEl !== document.body) {
        e.preventDefault();
        const id = selectedEl.getAttribute('data-edit-id');
        if (id) {
          window.postMessage({ type: 'DELETE_ELEMENT', payload: { id } }, '*');
        }
      }
    }
  });

  const notifyBuilderReady = () => {
    window.parent.postMessage({ type: 'BUILDER_READY' }, '*');
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', notifyBuilderReady, { once: true });
  } else {
    notifyBuilderReady();
  }

  window.addEventListener('load', notifyBuilderReady, { once: true });
</script>
`;
