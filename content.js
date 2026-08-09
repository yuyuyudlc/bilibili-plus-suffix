// ============================================================
// 这是插件的“核心逻辑”文件。
// 它会被浏览器自动放进每个网页中运行。
// popup.html / popup.css 只是插件开关的小页面，不负责加号。
// ============================================================

(() => {
  "use strict";

  // popup.js 可能主动再次注入本文件；防止重复注册事件监听器。
  if (globalThis.__bilibiliFactionSuffixLoaded) return;
  globalThis.__bilibiliFactionSuffixLoaded = true;

  const campSuffixes = {
    hazel: "-",
    komichi: "+",
    chaos: "±"
  };

  // 默认属于四时小路阵营。
  let selectedCamp = "komichi";
  let easterSuffixUntil = 0;

  const sydneyMinuteFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Australia/Sydney",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });

  // 记录用户最后操作过的输入框。
  // 点击“发送”按钮后，焦点可能已经离开输入框，所以需要记住它。
  let lastEditor = null;

  // 从插件存储中读取阵营。
  chrome.storage.local.get({
    selectedCamp: "komichi",
    easterSuffixUntil: 0
  }, (result) => {
    selectedCamp = result.selectedCamp;
    easterSuffixUntil = Number(result.easterSuffixUntil) || 0;
  });

  // 用户切换阵营后，已经打开的 B站页面立即更新。
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.selectedCamp) {
      selectedCamp = changes.selectedCamp.newValue;
    }
    if (areaName === "local" && changes.easterSuffixUntil) {
      easterSuffixUntil = Number(changes.easterSuffixUntil.newValue) || 0;
    }
  });

  function isSydneyEasterTime(date) {
    return sydneyMinuteFormatter.format(date) === "04:00";
  }

  function getCurrentSuffix() {
    const now = new Date();
    const easterSuffixActive = now.getTime() < easterSuffixUntil ||
      isSydneyEasterTime(now);

    return easterSuffixActive
      ? campSuffixes.chaos
      : campSuffixes[selectedCamp] || campSuffixes.komichi;
  }

  // ----------------------------------------------------------
  // 工具函数 1：判断一个网页元素是不是可以输入文字的框。
  // 支持：input、textarea、contenteditable。
  // ----------------------------------------------------------
  function isEditor(element) {
    if (!(element instanceof Element)) return false;

    return (
      element.matches('input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"]') ||
      element.matches("textarea") ||
      element.matches("[contenteditable]:not([contenteditable='false'])")
    );
  }

  // 有些 contenteditable 输入框里面还有 span，事件目标可能是 span。
  // 这个函数会向外找到真正的输入框。
  function findEditor(element) {
    if (!(element instanceof Element)) return null;
    if (isEditor(element)) return element;

    const parentEditor = element.closest(
      'input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], textarea, [contenteditable]:not([contenteditable="false"])'
    );

    return isEditor(parentEditor) ? parentEditor : null;
  }

  // ----------------------------------------------------------
  // 工具函数 2：读取输入框里的文字。
  // input / textarea 使用 value；contenteditable 使用 textContent。
  // ----------------------------------------------------------
  function getText(editor) {
    if (editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement) {
      return editor.value;
    }

    return editor.textContent || "";
  }

  // ----------------------------------------------------------
  // 工具函数 3：把新文字写回输入框，并通知网页“文字变化了”。
  // dispatchEvent 很重要，B站这类网页通常会监听 input 事件。
  // ----------------------------------------------------------
  function setText(editor, newText, insertedText) {
    if (editor instanceof HTMLInputElement || editor instanceof HTMLTextAreaElement) {
      // 从浏览器原生 prototype 取得 value setter。
      // 这样 React 等框架也能正确发现内容发生了变化。
      const prototype = editor instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
      const nativeValueSetter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;

      if (nativeValueSetter) {
        nativeValueSetter.call(editor, newText);
      } else {
        editor.value = newText;
      }
    } else {
      editor.textContent = newText;
    }

    editor.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: insertedText
    }));
  }

  // ----------------------------------------------------------
  // 最主要的功能：根据当前阵营添加对应后缀。
  // ----------------------------------------------------------
  function addSuffix(editor) {
    if (!isEditor(editor)) return false;

    const text = getText(editor);
    const textWithoutEndSpaces = text.trimEnd();
    const suffix = getCurrentSuffix();

    // 空内容不处理；已经有当前阵营后缀时不重复添加。
    if (textWithoutEndSpaces === "" || textWithoutEndSpaces.endsWith(suffix)) return false;

    setText(editor, textWithoutEndSpaces + suffix, suffix);
    return true;
  }

  // ----------------------------------------------------------
  // B站直播专用处理。
  // B站虽然使用 textarea，但 Vue 还保存了一份内部文字状态。
  // 所以要先阻止原来的 Enter，更新文字，稍等一下再点击真正的发送按钮。
  // ----------------------------------------------------------
  function isBilibiliDanmuEditor(editor) {
    return (
      location.hostname === "live.bilibili.com" &&
      editor instanceof HTMLTextAreaElement &&
      editor.matches("textarea.chat-input")
    );
  }

  function sendBilibiliDanmu(editor, keyboardEvent) {
    // 不让 B站立即拿旧文字发送。
    keyboardEvent.preventDefault();
    keyboardEvent.stopImmediatePropagation();

    addSuffix(editor);

    // input 事件先交给 Vue 处理，然后再点击 B站真正的发送按钮。
    window.setTimeout(() => {
      const chatBox = editor.parentElement;
      const sendButton =
        chatBox?.querySelector("button.send-btn") ||
        document.querySelector("button.send-btn");

      if (sendButton instanceof HTMLButtonElement && !sendButton.disabled) {
        sendButton.click();
      } else {
        console.warn("[发送时自动加 +] 没有找到 B站发送按钮");
      }
    }, 30);
  }

  // 用户点击或输入时，记住最近使用的输入框。
  function rememberEditor(event) {
    const editor = findEditor(event.target);
    if (editor) lastEditor = editor;
  }

  // ----------------------------------------------------------
  // 监听 Enter。
  // capture=true 让我们的代码在网页自己的发送代码之前运行。
  // event.isComposing 用于避免中文输入法选字时误加 +。
  // ----------------------------------------------------------
  function handleEditorKeydown(event) {
    if (event.key !== "Enter") return;
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.isComposing || event.keyCode === 229) return;

    const editor = findEditor(event.target);
    if (!editor) return;

    lastEditor = editor;

    if (isBilibiliDanmuEditor(editor)) {
      sendBilibiliDanmu(editor, event);
      return;
    }

    addSuffix(editor);
  }

  // ----------------------------------------------------------
  // 监听“发送 / 发布”按钮。
  // pointerdown 比 click 更早发生，这样能先加 +，再让网页发送。
  // ----------------------------------------------------------
  function handleSendButtonPointerdown(event) {
    if (!lastEditor) return;
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest(
      "button, [role='button'], input[type='button'], input[type='submit']"
    );
    if (!button) return;

    const buttonText = [
      button.textContent,
      button.getAttribute("value"),
      button.getAttribute("aria-label"),
      button.getAttribute("title")
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (/发送|发布|\bsend\b|\bpublish\b|\bpost\b/i.test(buttonText)) {
      addSuffix(lastEditor);
    }
  }

  // ----------------------------------------------------------
  // B站新版评论区使用了多层开放 Shadow DOM：
  // 输入框和“发布”按钮不在 document 的普通 DOM 树中。
  // 因此需要在 document 和每一层 Shadow Root 中分别安装监听器。
  // MutationObserver 负责继续发现稍后出现的评论框和回复框。
  // ----------------------------------------------------------
  const listenedRoots = new WeakSet();

  function discoverShadowRoots(root) {
    if (!root?.querySelectorAll) return;

    root.querySelectorAll("*").forEach((element) => {
      if (element.shadowRoot) listenToRoot(element.shadowRoot);
    });
  }

  function listenToRoot(root) {
    if (listenedRoots.has(root)) return;
    listenedRoots.add(root);

    root.addEventListener("focusin", rememberEditor, true);
    root.addEventListener("input", rememberEditor, true);
    root.addEventListener("keydown", handleEditorKeydown, true);
    root.addEventListener("pointerdown", handleSendButtonPointerdown, true);

    discoverShadowRoots(root);

    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.shadowRoot) listenToRoot(node.shadowRoot);
          discoverShadowRoots(node);
        });
      });
    });

    observer.observe(root, { childList: true, subtree: true });
  }

  listenToRoot(document);

  // 如果组件标签先出现在页面上、稍后才完成注册和 Shadow Root 创建，
  // 在注册完成后再扫描一次，避免错过已经存在的评论组件。
  [
    "bili-comments",
    "bili-comments-header-renderer",
    "bili-comment-box",
    "bili-comment-rich-textarea"
  ].forEach((tagName) => {
    customElements.whenDefined(tagName).then(() => discoverShadowRoots(document));
  });

  console.info("[B站阵营后缀] 插件逻辑已经加载");
})();
