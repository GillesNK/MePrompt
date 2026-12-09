(() => {
  if (window.__mepromptLoaded) return;
  window.__mepromptLoaded = true;

  const ROOT_ID = "meprompt-root";
  const FLOAT_ID = "meprompt-trigger";
  let activeEditor = null;
  let lastDraft = "";
  let clarificationAnswers = [];
  let requestInProgress = false;
  let modalBody = null;
  let activeTab = "optimize";
  let activeMode = "guided";
  let languageChoice = "same";
  let selectedSkillId = "auto";
  let detectedSkillId = "auto";
  let questionLanguage = "français";
  let activeProfileId = "";
  let accountPlan = "free";
  let licenseKey = "";
  let editingProfileId = null;
  let profiles = [];
  let favorites = [];
  let promptHistory = [];
  let librarySkillFilter = "all";
  let libraryDisplayLimit = 200;
  let draftForModal = "";
  let currentPreview = "";
  let optimizationId = "";
  let capturedPageContext = null;
  let includePageContext = true;
  let variableValues = {};
  let activeChainSteps = null;
  let activeChainStepIndex = 0;
  let chainState = null;
  let densityChoice = "actionable";
  let offlineModeChoice = false;
  let antiHallucinationChoice = true;
  let devilsAdvocateChoice = false;
  let generateVariantsChoice = false;
  let styleRules = "";
  let applyStyleChoice = true;
  let includeWebSearch = false;
  let currentWebResults = [];
  let answerBasket = [];
  let currentAssistantNode = null;
  let privacyShieldEnabled = true;
  let sensitiveTerms = [];
  let privacySettingsLoaded = false;
  let privacyMap = new Map();
  let privacySequence = 0;
  let chatBookmarks = {};
  let draftSaveTimer = 0;
  let currentDraftKey = "";
  let draftRestoreChecked = false;
  const dismissedDraftRestoreKeys = new Set();
  let suppressDraftSaveUntil = 0;
  let lastDraftRoute = location.pathname;
  let summaryTrigger;
  let basketTrigger;
  let restoreBanner;
  let claudeTriggerRetryCount = 0;
  let claudeTriggerRetryTimer = 0;
  let editorMutationTimer = 0;
  let pageMutationTimer = 0;
  let triggerSyncFrame = 0;
  let fallbackMessageCache = null;
  let fallbackMessageCacheAt = 0;
  const SKILL_META = {
    auto: { name: "Auto", intro: "MePrompt choisit la méthode la plus adaptée à votre demande.", introEn: "MePrompt selects the method that best fits your request." },
    graphiste: { name: "Graphiste", intro: "Nous allons structurer le prompt autour de la composition, du style visuel, de la lumière et du format.", introEn: "We’ll shape the prompt around composition, visual style, lighting, and format." },
    cineaste: { name: "Cinéaste", intro: "Nous allons préciser l’action, le mouvement de caméra, la lumière et le rythme de la vidéo.", introEn: "We’ll define the action, camera movement, lighting, and video pacing." },
    developpeur: { name: "Développeur", intro: "Nous allons clarifier les spécifications, les contraintes techniques et le livrable attendu.", introEn: "We’ll clarify the specifications, technical constraints, and expected deliverable." },
    marketing: { name: "Marketing", intro: "Nous allons préciser le public, le canal, le message et l’action attendue.", introEn: "We’ll define the audience, channel, message, and desired action." },
    stratege: { name: "Stratège", intro: "Nous allons cadrer l’objectif, l’horizon, les contraintes et le format d’analyse.", introEn: "We’ll frame the objective, time horizon, constraints, and analysis format." },
  };
  const SKILL_LUCIDE = { auto: "sparkles", graphiste: "image", cineaste: "film", developpeur: "code", marketing: "megaphone", stratege: "brain" };
  const observedRoots = new WeakSet();
  const observedRootList = new Set();
  const exportStatusStates = new WeakMap();
  const assistantActionBars = new WeakMap();
  const turnElementIds = new WeakMap();
  let turnIdSequence = 0;
  let floatingOutlineEl = null;
  let floatingOutlineCollapsed = window.innerWidth < 860;
  let floatingOutlineUserToggled = false;
  let floatingOutlineFilter = "questions";
  let activeOutlineTurnId = "";
  let lastFloatingOutlineSignature = "";
  let modalOutlineFilter = "all";
  let turnFlashTimer = 0;
  let lastFlashedTurnNode = null;
  let outlineStore = { key: "", items: [] };
  let scrollOutlineTimer = 0;
  let scrollActiveRaf = 0;
  const THINKING_BLOCK_SELECTOR = globalThis.MePromptPlatforms?.getThinkingSelectorForHost() || ".ds-think-content, [class*='ds-think' i], [data-testid*='think' i], [data-testid*='thought' i], [data-thinking='true'], [data-is-thinking='true']";
  const observer = new MutationObserver(handleEditorMutations);
  const responseObserver = new MutationObserver(handlePageMutations);
  const observeOptions = { childList: true, subtree: true };

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.setAttribute("data-meprompt-ui", "true");
  document.documentElement.append(root);

  const trigger = document.createElement("button");
  trigger.id = FLOAT_ID;
  trigger.className = "ap-trigger";
  trigger.type = "button";
  trigger.append(MePromptIcons.create("sparkles", 16), document.createTextNode("MePrompt"));
  trigger.setAttribute("aria-label", "Optimiser le brouillon avec MePrompt");
  trigger.addEventListener("click", beginOptimization);
  root.append(trigger);

  const chainTrigger = make("button", "ap-response-trigger ap-chain-trigger", "Passer à l’étape suivante");
  chainTrigger.type = "button";
  chainTrigger.hidden = true;
  chainTrigger.addEventListener("click", openNextChainStep);
  root.append(chainTrigger);

  const refineTrigger = make("button", "ap-response-trigger ap-refine-trigger", "");
  refineTrigger.append(MePromptIcons.create("wand", 14), document.createTextNode("Ajuster la réponse"));
  refineTrigger.type = "button";
  refineTrigger.hidden = true;
  refineTrigger.addEventListener("click", openRefineOptions);
  root.append(refineTrigger);

  summaryTrigger = make("button", "ap-response-trigger ap-summary-trigger", "");
  summaryTrigger.append(MePromptIcons.create("file", 14), document.createTextNode("Résumer & Relancer proprement"));
  summaryTrigger.type = "button";
  summaryTrigger.hidden = true;
  summaryTrigger.addEventListener("click", summarizeConversation);
  root.append(summaryTrigger);

  basketTrigger = make("button", "ap-response-trigger ap-basket-trigger", "");
  basketTrigger.append(MePromptIcons.create("plus", 14), document.createTextNode("Ajouter au panier"));
  basketTrigger.type = "button";
  basketTrigger.hidden = true;
  basketTrigger.addEventListener("click", () => {
    addCurrentResponseToBasket().catch((error) => flashExportStatus(basketTrigger, error.message || "Ajout au panier impossible"));
  });
  root.append(basketTrigger);

  restoreBanner = make("section", "ap-restore-banner");
  restoreBanner.hidden = true;
  restoreBanner.setAttribute("aria-label", "Brouillon sauvegardé");
  root.append(restoreBanner);

  const nativeTrigger = document.createElement("button");
  nativeTrigger.type = "button";
  nativeTrigger.className = "ap-native-trigger";
  nativeTrigger.append(MePromptIcons.create("sparkles", 14), document.createTextNode("MePrompt"));
  nativeTrigger.setAttribute("aria-label", "Ouvrir MePrompt (Alt+P)");
  nativeTrigger.addEventListener("click", beginOptimization);

  function findEditor() {
    const host = location.hostname;
    const platformEditors = globalThis.MePromptPlatforms?.findEditorsForHost(host) || [];
    const known = platformEditors.length ? platformEditors : ({
      "chatgpt.com": ["#prompt-textarea", "[contenteditable='true'][data-placeholder]"],
      "claude.ai": [
        "div.ProseMirror[contenteditable='true']",
        "div.ProseMirror[contenteditable='plaintext-only']",
        "[data-testid='chat-input']",
        "[contenteditable='true'][data-testid*='composer' i]",
        "[contenteditable='plaintext-only'][data-testid*='composer' i]",
        "[contenteditable='true'][data-placeholder]",
        "[contenteditable='plaintext-only'][data-placeholder]",
        "[role='textbox'][data-testid*='composer' i]",
        "textarea[placeholder]",
      ],
      "deepseek.com": [
        "textarea",
        ".ds-textarea textarea",
        ".ds-textarea",
        "[data-slate-editor='true']",
        "[contenteditable='true'][role='textbox']",
      ],
      "aistudio.google.com": ["ms-prompt-input-wrapper textarea", "ms-autosize-textarea textarea", "#prompt-textarea"],
      "gemini.google.com": ["rich-textarea [contenteditable='true']", "[contenteditable='true'][aria-label*='prompt' i]"],
      "www.google.com": ["textarea[aria-label*='Ask anything' i]", "input[aria-label*='Ask anything' i]", "[contenteditable='true'][aria-label*='Ask anything' i]", "[role='textbox'][aria-label*='Ask anything' i]", "[role='searchbox'][aria-label*='Ask anything' i]"],
      "google.com": ["textarea[aria-label*='Ask anything' i]", "input[aria-label*='Ask anything' i]", "[contenteditable='true'][aria-label*='Ask anything' i]", "[role='textbox'][aria-label*='Ask anything' i]", "[role='searchbox'][aria-label*='Ask anything' i]"],
      "midjourney.com": ["textarea[placeholder*='prompt' i]", "[contenteditable='true'][data-placeholder]"]
    }[host] || (host.endsWith(".deepseek.com") ? [
      "textarea",
      ".ds-textarea textarea",
      ".ds-textarea",
      "[data-slate-editor='true']",
      "[contenteditable='true'][role='textbox']",
    ] : []));
    const candidates = new Set();
    for (const selector of [...known, "textarea", "[contenteditable='true']", "[contenteditable='plaintext-only']", "[data-slate-editor='true']", "[data-lexical-editor='true']", "[role='textbox']", "input:not([type])", "input[type='text']"]) {
      queryAllOpenRoots(selector).forEach((node) => candidates.add(node));
    }

    const promptWords = /prompt|message|ask|question|describe|write|create|generate|imagine|draw|video|image|audio|music|speak|transcri|script|type|enter|demande|message|décri|écri|dessin|vidéo|image|audio|musique|saisissez|tapez|demandez/;
    const visibleEditors = [...candidates].filter((node) => {
      if (!(node instanceof HTMLElement) || !node.isConnected || node.closest(`#${ROOT_ID}`)) return false;
      const explicitPromptEditor = known.some((selector) => { try { return node.matches(selector); } catch (_error) { return false; } });
      if ((!explicitPromptEditor && node.matches("input[type='search'], input[role='searchbox']")) || node.matches("[aria-hidden='true'], [disabled], [readonly]")) return false;
      if (node.getAttribute("contenteditable") === "false") return false;
      const style = getComputedStyle(node);
      const rect = node.getBoundingClientRect();
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
      if (rect.width < 140 || rect.height < 20 || rect.bottom < 0 || rect.top > window.innerHeight) return false;
      if (!explicitPromptEditor && node.closest("[role='search'], form[role='search'], nav")) return false;
      const hint = [node.getAttribute("placeholder"), node.getAttribute("aria-label"), node.getAttribute("data-placeholder"), node.getAttribute("name"), node.id].filter(Boolean).join(" ").toLowerCase();
      if (!explicitPromptEditor && /search|recherche|搜索|поиск/.test(hint)) return false;
      if (node instanceof HTMLInputElement && !promptWords.test(hint)) return false;
      return true;
    });
    visibleEditors.sort((a, b) => editorScore(b, promptWords, known) - editorScore(a, promptWords, known));
    return visibleEditors[0] || null;
  }

  function scheduleTriggerSync() {
    if (triggerSyncFrame) return;
    triggerSyncFrame = window.requestAnimationFrame(() => {
      triggerSyncFrame = 0;
      syncTrigger();
      if (!floatingOutlineUserToggled) {
        const nextCollapsed = window.innerWidth < 860;
        if (nextCollapsed !== floatingOutlineCollapsed) {
          floatingOutlineCollapsed = nextCollapsed;
          if (floatingOutlineEl) floatingOutlineEl.classList.toggle("ap-collapsed", floatingOutlineCollapsed);
        }
      }
    });
  }

  function editorScore(node, promptWords, knownSelectors) {
    const hint = [node.getAttribute("placeholder"), node.getAttribute("aria-label"), node.getAttribute("data-placeholder"), node.getAttribute("name"), node.id].filter(Boolean).join(" ").toLowerCase();
    let score = promptWords.test(hint) ? 100 : 0;
    if (node instanceof HTMLTextAreaElement || node.isContentEditable || node.getAttribute("role") === "textbox") score += 15;
    if (knownSelectors.some((selector) => {
      try { return node.matches(selector); } catch (_error) { return false; }
    })) score += 200;
    if (node.closest("main, [role='main']")) score += 10;
    const rect = node.getBoundingClientRect();
    if (rect.bottom > window.innerHeight * 0.55) score += 8;
    score += Math.min(rect.width * rect.height / 12000, 10);
    return score;
  }

  function observeOpenRoots(tree) {
    if (!tree || observedRoots.has(tree)) return;
    observedRoots.add(tree);
    observedRootList.add(tree);
    observer.observe(tree, observeOptions);
    tree.querySelectorAll?.("*").forEach((node) => {
      if (node.shadowRoot) observeOpenRoots(node.shadowRoot);
    });
  }

  function queryAllOpenRoots(selector) {
    const matches = [];
    observeOpenRoots(document.documentElement);
    observedRootList.forEach((tree) => matches.push(...tree.querySelectorAll(selector)));
    return matches;
  }

  function syncTrigger() {
    if (location.pathname !== lastDraftRoute) {
      lastDraftRoute = location.pathname;
      draftRestoreChecked = false;
      restoreBanner.hidden = true;
      activeOutlineTurnId = "";
      lastFloatingOutlineSignature = "";
      syncResponseTools();
    }
    observeOpenRoots(document.documentElement);
    const editor = activeEditor?.isConnected && location.pathname === lastDraftRoute ? activeEditor : findEditor();
    activeEditor = editor;
    if (editor && !draftRestoreChecked) {
      draftRestoreChecked = true;
      restoreSavedDraftIfAvailable().catch(() => {});
    }
    if (!editor || root.querySelector(".ap-overlay")) {
      if (!editor && !root.querySelector(".ap-overlay") && location.hostname !== "www.google.com" && location.hostname !== "google.com") {
        nativeTrigger.remove();
        trigger.hidden = false;
        trigger.style.top = `${Math.max(12, window.innerHeight - trigger.offsetHeight - 24)}px`;
        trigger.style.left = `${Math.max(12, window.innerWidth - trigger.offsetWidth - 24)}px`;
        return;
      }
      if (!root.querySelector(".ap-overlay") && location.hostname === "claude.ai") {
        claudeTriggerRetryCount += 1;
        clearTimeout(claudeTriggerRetryTimer);
        claudeTriggerRetryTimer = window.setTimeout(() => {
          claudeTriggerRetryCount = 0;
          syncTrigger();
        }, claudeTriggerRetryCount <= 3 ? 300 : 1200);
        if (claudeTriggerRetryCount <= 3) return;
      } else if (location.hostname !== "claude.ai") {
        claudeTriggerRetryCount = 0;
      }
      trigger.hidden = true;
      nativeTrigger.hidden = true;
      return;
    }
    if (location.hostname === "claude.ai") {
      claudeTriggerRetryCount = 0;
      clearTimeout(claudeTriggerRetryTimer);
    }

    const rect = editor.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      trigger.hidden = true;
      nativeTrigger.hidden = true;
      return;
    }

    const toolbar = findToolbar(editor);
    if (placeNativeTriggerAfterVoice(editor, toolbar)) return;
    if (toolbar) {
      if (nativeTrigger.parentElement !== toolbar) toolbar.append(nativeTrigger);
      nativeTrigger.hidden = false;
      trigger.hidden = true;
      return;
    }

    nativeTrigger.remove();
    trigger.hidden = false;
    const margin = 12;
    const top = Math.max(12, Math.min(window.innerHeight - 56, rect.top + Math.min(rect.height, 56) - 48));
    const left = Math.max(12, Math.min(window.innerWidth - trigger.offsetWidth - 12, rect.right - trigger.offsetWidth - margin));
    trigger.style.top = `${top}px`;
    trigger.style.left = `${left}px`;
  }

  function placeNativeTriggerAfterVoice(editor, toolbar) {
    const voiceSelector = [
      "button[data-testid*='speech' i]",
      "button[data-testid*='voice' i]",
      "button[aria-label*='microphone' i]",
      "button[aria-label*='micro' i]",
      "button[aria-label*='voice' i]",
      "button[aria-label*='vocal' i]",
      "button[aria-label*='dictat' i]",
      "button[aria-label*='speech' i]",
      "button[aria-label*='talk' i]",
      "button[aria-label*='record' i]",
      "button[title*='microphone' i]",
      "button[title*='voice' i]",
      "button[title*='vocal' i]",
      "button[title*='dictat' i]",
      "[role='button'][aria-label*='microphone' i]",
      "[role='button'][aria-label*='voice' i]",
      "[role='button'][aria-label*='vocal' i]",
    ].join(",");
    const form = editor.closest("form");
    const roots = [toolbar, form];
    for (let ancestor = editor.parentElement, depth = 0; ancestor && depth < 5; ancestor = ancestor.parentElement, depth += 1) {
      roots.push(ancestor);
    }

    let voiceButton = null;
    for (const searchRoot of new Set(roots)) {
      if (!searchRoot) continue;
      const candidates = [...searchRoot.querySelectorAll(voiceSelector)].filter((candidate) => {
        if (!(candidate instanceof HTMLElement) || candidate.closest(`#${ROOT_ID}`)) return false;
        const label = `${candidate.getAttribute("aria-label") || ""} ${candidate.getAttribute("title") || ""} ${candidate.getAttribute("data-testid") || ""} ${candidate.textContent || ""}`;
        const rect = candidate.getBoundingClientRect();
        const style = getComputedStyle(candidate);
        return /voice|microphone|micro\b|dictat|speech|vocal|vocale|parler|talk|record|audio|écout|saisie vocale/i.test(label)
          && rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
      });
      if (candidates.length) {
        const editorRect = editor.getBoundingClientRect();
        voiceButton = candidates.sort((a, b) => {
          const aRect = a.getBoundingClientRect();
          const bRect = b.getBoundingClientRect();
          return Math.hypot(aRect.left - editorRect.left, aRect.top - editorRect.top)
            - Math.hypot(bRect.left - editorRect.left, bRect.top - editorRect.top);
        })[0];
        break;
      }
    }
    if (!voiceButton) return false;

    const placementRoot = toolbar?.contains(voiceButton) ? toolbar : voiceButton.parentElement;
    let anchor = voiceButton;
    while (placementRoot && anchor.parentElement && anchor.parentElement !== placementRoot) {
      anchor = anchor.parentElement;
    }
    if (anchor.parentElement) {
      if (anchor.nextElementSibling !== nativeTrigger) anchor.after(nativeTrigger);
    } else {
      (placementRoot || toolbar)?.append(nativeTrigger);
    }
    nativeTrigger.hidden = false;
    trigger.hidden = true;
    return true;
  }

  function findToolbar(editor) {
    const form = editor.closest("form");
    const toolbarSelector = "[role='toolbar'], [data-testid*='composer-actions' i], [class*='composer-actions' i], [class*='toolbar' i]";
    const scopes = [form];
    for (let ancestor = editor.parentElement, depth = 0; ancestor && depth < 6; ancestor = ancestor.parentElement, depth += 1) {
      scopes.push(ancestor);
    }
    for (const scope of new Set(scopes)) {
      if (!scope) continue;
      const named = scope.matches(toolbarSelector) ? scope : scope.querySelector(toolbarSelector);
      if (named && !named.closest(`#${ROOT_ID}`)) return named;
      const send = [...scope.querySelectorAll("button, [role='button']")].find((button) =>
        /send|submit|generate|envoyer|générer|создать/i.test(`${button.getAttribute("aria-label") || ""} ${button.title || ""} ${button.innerText || ""}`));
      if (send?.parentElement && !send.parentElement.closest(`#${ROOT_ID}`)) return send.parentElement;
    }
    return null;
  }

  function findLastAssistantMessage() {
    const platform = globalThis.MePromptPlatforms?.getPlatform();
    if (platform && (platform.mode === "chat" || platform.mode === "search" || platform.mode === "builder")) {
      const fromConversation = findConversationMessages().filter((entry) => !entry.fallback && entry.speaker === "Assistant").at(-1)?.node;
      if (fromConversation) return fromConversation;
    }
    if (isGoogleAiMode()) {
      const googleMessages = findGoogleAiMessages();
      const googleAnswer = googleMessages.filter((entry) => entry.speaker === "Assistant").at(-1);
      if (googleAnswer?.node?.isConnected) return googleAnswer.node;
    }
    const selector = "[data-message-author-role='assistant'], [data-testid*='assistant' i], [data-testid*='model-response' i], [data-testid*='response-content' i], .model-response-text, message-content, model-response, .font-claude-response, .font-claude-message";
    const candidates = queryAllOpenRoots(selector).filter((node) => {
      if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`)) return false;
      const text = messageText(node).trim();
      const rect = node.getBoundingClientRect();
      return text.length >= 25 && rect.width > 100 && rect.height > 15 && getComputedStyle(node).display !== "none";
    });
    const matched = candidates.sort((a, b) => a.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom).at(-1);
    if (matched) return matched;

    const fallbackSelector = ".ds-markdown, [class*='markdown' i], [data-testid*='chat-message' i], [class*='message-content' i]";
    return queryAllOpenRoots(fallbackSelector).filter((node) => {
      if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`)) return false;
      const text = messageText(node).trim();
      const rect = node.getBoundingClientRect();
      const ancestorLabels = `${node.className || ""} ${node.parentElement?.className || ""} ${node.parentElement?.parentElement?.className || ""}`;
      return text.length >= 25 && rect.width > 100 && rect.height > 15
        && getComputedStyle(node).display !== "none"
        && !/user|human|question|prompt/i.test(ancestorLabels);
    }).sort((a, b) => {
      const relation = a.compareDocumentPosition(b);
      return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
    }).at(-1) || null;
  }

  function isGoogleAiMode() {
    if (!/^(?:www\.)?google\./i.test(location.hostname)) return false;
    return location.pathname === "/ai" || location.pathname.startsWith("/ai/") || location.pathname === "/aimode" || location.pathname.startsWith("/aimode/") || /(?:^|&)udm=50(?:&|$)/.test(location.search.slice(1)) || Boolean(
      document.querySelector('div[data-async-type="folsrch"], div[aria-label*="AI Mode" i]'),
    );
  }

  function googleAiRoot() {
    return document.querySelector('div[data-async-type="folsrch"]')
      || document.querySelector('div[aria-label*="AI Mode" i]')
      || document.querySelector("#rso")
      || document.querySelector("main");
  }

  function googleUserTurnText(value) {
    const text = String(value || "").trim();
    const separator = text.indexOf(":");
    if (separator < 0) return null;
    const label = text.slice(0, separator).normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^\p{L}]/gu, "").toLowerCase();
    if (!["yousaid", "yousent", "youasked", "yousearchedfor", "vousavezdit", "vousavezdemande", "vousavezenvoye"].includes(label)) return null;
    return text.slice(separator + 1).trim();
  }

  function findGoogleAiMessages() {
    const rootNode = googleAiRoot();
    if (!rootNode) return [];
    const headingSelector = "h2, h3, [role='heading'], div";
    const markers = [...rootNode.querySelectorAll(headingSelector)].filter((node) => {
      if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`)) return false;
      const text = messageText(node).trim();
      const bounds = node.getBoundingClientRect();
      if (googleUserTurnText(text) === null || bounds.width < 80 || getComputedStyle(node).display === "none") return false;
      return ![...node.querySelectorAll(headingSelector)].some((child) => googleUserTurnText(messageText(child).trim()) !== null);
    });

    const getAnswerNode = (marker, nextMarker) => {
      let cursor = marker;
      let best = null;
      const visited = new Set();
      while (cursor && cursor !== rootNode) {
        let sibling = cursor.nextElementSibling;
        while (sibling && !visited.has(sibling)) {
          visited.add(sibling);
          if (sibling === nextMarker || (nextMarker && sibling.contains(nextMarker))) return best;
          if ([...sibling.querySelectorAll(headingSelector)].some((child) => googleUserTurnText(messageText(child).trim()) !== null)) return best;
          const text = messageText(sibling).trim();
          const rect = sibling.getBoundingClientRect();
          if (text.length >= 25 && rect.width >= 100 && rect.height >= 10 && getComputedStyle(sibling).display !== "none") {
            if (!best || text.length > messageText(best).trim().length) best = sibling;
          }
          sibling = sibling.nextElementSibling;
        }
        cursor = cursor.parentElement;
      }
      return best;
    };

    const messages = [];
    markers.forEach((marker, index) => {
      const userText = googleUserTurnText(messageText(marker).trim());
      if (!userText) return;
      messages.push({ node: marker, speaker: "Utilisateur", text: userText });
      const answerNode = getAnswerNode(marker, markers[index + 1] || null);
      if (answerNode) messages.push({ node: answerNode, speaker: "Assistant", text: messageText(answerNode).trim() });
    });
    const orderedMessages = messages.filter((entry) => entry.text).sort((a, b) => {
      const relation = a.node.compareDocumentPosition(b.node);
      return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
    });
    if (orderedMessages.some((entry) => entry.speaker === "Assistant")) return orderedMessages;

    // Google has several AI Mode layouts. If it no longer exposes "You said:" labels,
    // use the dedicated AI response region as a last-resort answer target.
    const answerRoot = document.querySelector('div[data-async-type="folsrch"]')
      || document.querySelector('[aria-label*="AI response" i], [aria-label*="AI overview" i]')
      || document.querySelector("#rso")
      || (rootNode !== document.querySelector("main") ? rootNode : null);
    if (answerRoot instanceof HTMLElement) {
      const candidates = [answerRoot, ...answerRoot.querySelectorAll("[data-async-type], [data-attrid], [role='article'], p, .MjjYud")]
        .filter((node) => {
          if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`)) return false;
          const text = messageText(node).trim();
          const rect = node.getBoundingClientRect();
          return text.length >= 40 && text.length <= 30000 && rect.width >= 120 && rect.height >= 20
            && getComputedStyle(node).display !== "none" && getComputedStyle(node).visibility !== "hidden"
            && googleUserTurnText(text) === null;
        });
      const answer = candidates.sort((a, b) => messageText(b).trim().length - messageText(a).trim().length)[0];
      if (answer) return [...orderedMessages, { node: answer, speaker: "Assistant", text: messageText(answer).trim() }].sort((a, b) => {
        const relation = a.node.compareDocumentPosition(b.node);
        return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
      });
    }
    return orderedMessages;
  }

  function findClaudeConversationMessages() {
    const mainRoot = document.querySelector("[role='main']") || document.querySelector("main")
      || document.querySelector("#root") || document.querySelector("#app") || document.body;
    const isInPageRoot = (node, targetRoot) => {
      let current = node;
      while (current) {
        if (current === targetRoot) return true;
        const tree = current.getRootNode();
        current = current.parentElement || (tree instanceof ShadowRoot ? tree.host : null);
      }
      return false;
    };

    const userSelector = "[data-testid='user-message'], .font-user-message";
    const assistantSelector = ".font-claude-message, .font-claude-response, [data-testid='assistant-message'], [data-is-streaming]";
    const allRoleNodes = queryAllOpenRoots(`${userSelector}, ${assistantSelector}`).filter((node) => (
      isVisibleConversationNode(node) && !node.closest("nav, aside, header, footer")
    ));
    const hasInMain = mainRoot instanceof HTMLElement && allRoleNodes.some((node) => isInPageRoot(node, mainRoot));
    const pageRoot = hasInMain ? mainRoot : document.body;
    if (!(pageRoot instanceof HTMLElement)) return [];

    const userNodes = allRoleNodes.filter((node) => node.matches(userSelector) && isInPageRoot(node, pageRoot))
      .filter((node, _, nodes) => !nodes.some((parent) => parent !== node && parent.contains(node)));
    const assistantCandidates = allRoleNodes.filter((node) => node.matches(assistantSelector) && isInPageRoot(node, pageRoot))
      .filter((node, _, nodes) => !nodes.some((parent) => parent !== node && parent.contains(node)))
      .filter((node) => !userNodes.some((user) => node.contains(user) || user.contains(node)));
    const entries = [];
    const seenNodes = new Set();
    const addEntry = (node, speaker) => {
      if (seenNodes.has(node)) return;
      const text = messageText(node).trim();
      if (!text) return;
      seenNodes.add(node);
      entries.push({ node, speaker, text });
    };

    userNodes.forEach((node) => addEntry(node, "Utilisateur"));
    assistantCandidates.forEach((node) => {
      const turn = node.closest("[data-test-render-count], [data-testid='chat-message'], [data-testid*='conversation-turn' i], [data-message-id], [data-turn-id], article, [role='article']");
      let messageNode = turn && isInPageRoot(turn, pageRoot) && !userNodes.some((user) => turn.contains(user)) ? turn : node;
      if (messageNode === node) {
        for (let ancestor = node.parentElement, depth = 0; ancestor && ancestor !== pageRoot && depth < 8; ancestor = ancestor.parentElement, depth += 1) {
          if (!isInPageRoot(ancestor, pageRoot) || userNodes.some((user) => ancestor.contains(user))) break;
          if (assistantCandidates.filter((candidate) => ancestor.contains(candidate)).length > 1) messageNode = ancestor;
        }
      }
      addEntry(messageNode, "Assistant");
    });

    return sortConversationEntries(entries);
  }

  function isVisibleConversationNode(node) {
    if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}, [aria-hidden='true'], [hidden]`)) return false;
    for (let cur = node, depth = 0; cur && depth < 4; cur = cur.parentElement, depth += 1) {
      const style = getComputedStyle(cur);
      if (style.display === "none" || style.visibility === "hidden") return false;
    }
    return messageText(node).trim().length >= 1;
  }

  function sortConversationEntries(entries) {
    return entries.sort((a, b) => {
      const relation = a.node.compareDocumentPosition(b.node);
      if (!(relation & Node.DOCUMENT_POSITION_DISCONNECTED)) {
        return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
      }
      return a.node.getBoundingClientRect().top - b.node.getBoundingClientRect().top;
    });
  }

  function findChatGptConversationMessages() {
    const roleSelector = "[data-message-author-role='user'], [data-message-author-role='assistant']";
    const turnSelector = "article[data-testid^='conversation-turn-'], div[data-testid^='conversation-turn-']";
    const turns = queryAllOpenRoots(turnSelector).filter(isVisibleConversationNode)
      .filter((node) => !node.parentElement?.closest(turnSelector));
    const entries = [];
    const seenNodes = new Set();
    const addRoleNode = (node) => {
      if (seenNodes.has(node)) return;
      const role = node.getAttribute("data-message-author-role");
      const text = messageText(node).trim();
      if (!text || (role !== "user" && role !== "assistant")) return;
      seenNodes.add(node);
      entries.push({ node, speaker: role === "user" ? "Utilisateur" : "Assistant", text });
    };

    turns.forEach((turn) => {
      const roleNodes = [...turn.querySelectorAll(roleSelector)].filter(isVisibleConversationNode);
      if (roleNodes.length) roleNodes.forEach(addRoleNode);
      else if (turn.matches(roleSelector)) addRoleNode(turn);
    });
    queryAllOpenRoots(roleSelector).filter(isVisibleConversationNode).forEach(addRoleNode);
    return sortConversationEntries(entries);
  }

  function findDeepSeekConversationMessages() {
    const turnSelector = ".ds-message";
    const turns = queryAllOpenRoots(turnSelector).filter(isVisibleConversationNode)
      .filter((node) => !node.parentElement?.closest(turnSelector));
    const seenNodes = new Set();
    const entries = turns.map((turn) => {
      const assistantContent = turn.querySelector(".ds-markdown");
      const isThinkingTurn = Boolean(turn.querySelector(".ds-think-content, [class*='ds-think' i]"));
      if (!assistantContent && isThinkingTurn) return null;
      const node = assistantContent || turn;
      const text = messageText(node).trim();
      if (!text) return null;
      seenNodes.add(node);
      seenNodes.add(turn);
      return { node, speaker: assistantContent ? "Assistant" : "Utilisateur", text };
    }).filter(Boolean);
    queryAllOpenRoots(".ds-markdown").filter(isVisibleConversationNode).forEach((md) => {
      if (seenNodes.has(md) || [...seenNodes].some((seen) => seen.contains(md) || md.contains(seen))) return;
      const text = messageText(md).trim();
      if (!text) return;
      seenNodes.add(md);
      entries.push({ node: md, speaker: "Assistant", text });
    });
    return sortConversationEntries(entries);
  }

  function findConversationMessages() {
    let googleMessages = [];
    if (isGoogleAiMode()) {
      googleMessages = findGoogleAiMessages();
      if (googleMessages.some((entry) => entry.speaker === "Assistant")) return googleMessages;
    }
    const platformMessages = globalThis.MePromptPlatforms?.findConversationMessagesForHost({
      queryAllOpenRoots,
      isVisibleConversationNode,
      messageText,
      sortConversationEntries,
      rootId: ROOT_ID,
    });
    if (Array.isArray(platformMessages) && platformMessages.length) {
      return [...googleMessages, ...platformMessages];
    }
    const selector = [
      "[data-message-author-role='user']",
      "[data-message-author-role='assistant']",
      "[data-testid*='user-message' i]",
      "[data-testid*='human-turn' i]",
      "[data-testid*='user-query' i]",
      "[data-testid*='conversation-turn' i]",
      "[data-testid*='assistant' i]",
      "[data-testid*='model-response' i]",
      "[data-testid*='response-content' i]",
      "[data-message-id]",
      "[data-turn-id]",
      "cib-message",
      "ms-chat-turn",
      "chat-message",
      ".font-user-message",
      ".font-claude-message",
      ".font-claude-response",
      "user-query",
      "message-content",
      "model-response",
      ".query-text",
    ].join(",");
    const candidates = queryAllOpenRoots(selector).filter((node) => {
      if (!isVisibleConversationNode(node) || node.closest("nav, aside, header, footer")) return false;
      const parentMessage = node.parentElement?.closest(selector);
      return !parentMessage;
    });
    const recognized = candidates.map((node) => {
      const roleNode = node.matches("[data-message-author-role], [data-testid*='user-message' i], [data-testid*='assistant' i], [data-testid*='human-turn' i], [data-testid*='user-query' i]")
        ? node
        : node.querySelector("[data-message-author-role], [data-testid*='user-message' i], [data-testid*='assistant' i], [data-testid*='human-turn' i], [data-testid*='user-query' i]") || node;
      const role = `${roleNode.getAttribute("data-message-author-role") || ""} ${roleNode.getAttribute("data-testid") || ""} ${roleNode.getAttribute("aria-label") || ""} ${roleNode.className || ""} ${roleNode.tagName || ""}`;
      const roleText = String(role).toLowerCase();
      const speaker = /user|human|query/.test(roleText) ? "Utilisateur" : "Assistant";
      return { node, speaker, text: messageText(node).trim() };
    }).filter((entry) => entry.text).sort((a, b) => {
      const relation = a.node.compareDocumentPosition(b.node);
      return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
    });
    if (recognized.length && (recognized.some((entry) => entry.speaker === "Assistant") || !genericPreviewCheck())) {
      return [...googleMessages, ...recognized];
    }

    function genericPreviewCheck() {
      return queryAllOpenRoots(".ds-markdown, [class*='markdown' i], [data-testid*='chat-message' i], [class*='message-content' i]")
        .some((node) => isVisibleConversationNode(node) && !node.closest("nav, header, footer"));
    }

    const generic = queryAllOpenRoots(".ds-markdown, [class*='markdown' i], [data-testid*='chat-message' i], [class*='message-content' i]")
      .filter((node) => {
        if (!isVisibleConversationNode(node) || node.closest("nav, header, footer")) return false;
        return ![...node.querySelectorAll(".ds-markdown, [class*='markdown' i], [data-testid*='chat-message' i], [class*='message-content' i]")].some((child) => messageText(child).trim().length >= 1);
      }).map((node) => {
        const labels = `${node.className || ""} ${node.parentElement?.className || ""} ${node.parentElement?.parentElement?.className || ""} ${node.getAttribute("data-testid") || ""}`.toLowerCase();
        return { node, speaker: /user|human|question|prompt/.test(labels) ? "Utilisateur" : "Assistant", text: messageText(node).trim() };
      }).filter((entry) => entry.text).sort((a, b) => {
        const relation = a.node.compareDocumentPosition(b.node);
        return relation & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : relation & Node.DOCUMENT_POSITION_PRECEDING ? 1 : 0;
      });
    if (generic.some((entry) => entry.speaker === "Assistant")) return [...googleMessages, ...generic];

    const structural = globalThis.MePromptPlatforms?.detectStructuralChatTurns({
      queryAllOpenRoots,
      isVisibleConversationNode,
      messageText,
      sortConversationEntries,
      rootId: ROOT_ID,
    });
    if (Array.isArray(structural) && structural.length) return [...googleMessages, ...structural];
    const fallback = findLastAssistantMessage();
    if (fallback) return [...googleMessages, { node: fallback, speaker: "Assistant", text: messageText(fallback).trim() }];

    const pageRoot = document.querySelector("[role='main']") || document.querySelector("main")
      || document.querySelector("#root") || document.querySelector("#app") || document.body;
    if (!(pageRoot instanceof HTMLElement)) return googleMessages;
    if (fallbackMessageCache?.node === pageRoot && pageRoot.isConnected && Date.now() - fallbackMessageCacheAt < 2000) {
      return [...googleMessages, fallbackMessageCache];
    }
    const clone = pageRoot.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,nav,header,footer,aside,button,input,textarea,select,[aria-hidden='true'],[data-meprompt-ui],.ap-message-export-toolbar")
      .forEach((node) => node.remove());
    const pageText = (clone.innerText || clone.textContent || "").replace(/\n[ \t]+/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 70000);
    if (pageText.length < 40) return googleMessages;
    fallbackMessageCache = { node: pageRoot, speaker: "Assistant", text: pageText, fallback: true };
    fallbackMessageCacheAt = Date.now();
    return [...googleMessages, fallbackMessageCache];
  }

  const BLOCK_TEXT_TAGS = new Set(["P", "DIV", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "PRE", "BLOCKQUOTE", "TR", "SECTION", "ARTICLE"]);

  function extractBlockText(rootNode) {
    const parts = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push(node.nodeValue || "");
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.tagName === "BR") {
        parts.push("\n");
        return;
      }
      const isBlock = BLOCK_TEXT_TAGS.has(node.tagName);
      if (isBlock && parts.length && !parts[parts.length - 1].endsWith("\n")) parts.push("\n");
      node.childNodes.forEach(walk);
      if (isBlock && parts.length && !parts[parts.length - 1].endsWith("\n")) parts.push("\n");
    };
    walk(rootNode);
    return parts.join("").replace(/\n{3,}/g, "\n\n").trim();
  }

  function messageText(node) {
    if (!(node instanceof HTMLElement)) return "";
    const clone = node.cloneNode(true);
    clone.querySelectorAll(`button, [role='button'], script, style, noscript, [aria-hidden='true'], [data-testid*='action' i], ${THINKING_BLOCK_SELECTOR}, .ap-message-export-toolbar, .ap-native-response-actions`).forEach((item) => item.remove());
    const rendered = clone.innerText;
    if (rendered && rendered.trim()) return rendered;
    return extractBlockText(clone) || clone.textContent || "";
  }

  function getConversationTranscript() {
    const messages = findConversationMessages();
    if (messages.length) return messages.map(({ speaker, text }) => `${speaker} : ${text}`).join("\n\n");
    const fallback = findLastAssistantMessage();
    return fallback ? `Assistant : ${fallback.innerText || fallback.textContent || ""}` : "";
  }

  function escapeHtml(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  }

  function markdownInlineHtml(value) {
    return escapeHtml(value)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_]+)__/g, "<strong>$1</strong>")
      .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>")
      .replace(/(?<!_)_([^_]+)_(?!_)/g, "<em>$1</em>");
  }

  function markdownToCleanHtml(markdown) {
    const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
    const output = [];
    let index = 0;
    while (index < lines.length) {
      const line = lines[index];
      if (/^\s*```/.test(line)) {
        index += 1;
        const code = [];
        while (index < lines.length && !/^\s*```/.test(lines[index])) code.push(lines[index++]);
        index += index < lines.length ? 1 : 0;
        output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
        continue;
      }
      if (/^\s*\|.*\|\s*$/.test(line) && index + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[index + 1])) {
        const rows = [line];
        index += 2;
        while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) rows.push(lines[index++]);
        const cells = rows.map((row) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => markdownInlineHtml(cell.trim())));
        output.push(`<table><thead><tr>${cells[0].map((cell) => `<th>${cell}</th>`).join("")}</tr></thead><tbody>${cells.slice(1).map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
        continue;
      }
      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        output.push(`<h${level}>${markdownInlineHtml(heading[2])}</h${level}>`);
        index += 1;
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) items.push(`<li>${markdownInlineHtml(lines[index++].replace(/^\s*[-*+]\s+/, ""))}</li>`);
        output.push(`<ul>${items.join("")}</ul>`);
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        const items = [];
        while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) items.push(`<li>${markdownInlineHtml(lines[index++].replace(/^\s*\d+[.)]\s+/, ""))}</li>`);
        output.push(`<ol>${items.join("")}</ol>`);
        continue;
      }
      if (!line.trim()) { index += 1; continue; }
      const paragraph = [line.trim()];
      index += 1;
      while (index < lines.length && lines[index].trim() && !/^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|```|\|.*\|\s*$)/.test(lines[index])) paragraph.push(lines[index++].trim());
      output.push(`<p>${paragraph.map(markdownInlineHtml).join("<br>")}</p>`);
    }
    return output.join("\n");
  }

  function markdownToPlain(markdown) {
    return String(markdown || "").replace(/```[^\n]*\n([\s\S]*?)```/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*[-*+]\s+/gm, "• ")
      .replace(/^\s*\d+[.)]\s+/gm, "• ")
      .replace(/^\s*\|?\s*:?-{3,}[^\n]*$/gm, "")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "$1")
      .replace(/(?<!_)_([^_]+)_(?!_)/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^\s*\|/gm, "")
      .replace(/\|\s*$/gm, "")
      .replace(/\s*\|\s*/g, "\t")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function cleanResponseHtml(message) {
    const sourceText = messageText(message);
    if (/(^|\n)\s*(#{1,6}\s|```|\|.+\|\s*$)|\*\*[^*]+\*\*/m.test(sourceText)) return markdownToCleanHtml(sourceText);
    const copy = message.cloneNode(true);
    copy.querySelectorAll(`script, style, noscript, button, svg, [aria-hidden='true'], [data-testid*='copy' i], [data-testid*='action' i], ${THINKING_BLOCK_SELECTOR}, .ap-message-export-toolbar, .ap-native-response-actions`).forEach((node) => node.remove());
    const allowed = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "PRE", "CODE", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "BLOCKQUOTE", "STRONG", "B", "EM", "I", "A", "BR", "HR", "DIV", "SPAN"]);
    [...copy.querySelectorAll("*")].reverse().forEach((node) => {
      const href = node.tagName === "A" ? node.getAttribute("href") : null;
      [...node.attributes].forEach((attribute) => node.removeAttribute(attribute.name));
      if (href && /^https?:\/\//i.test(href)) node.setAttribute("href", href);
      if (!allowed.has(node.tagName)) node.replaceWith(...node.childNodes);
    });
    const semanticCount = copy.querySelectorAll("p,h1,h2,h3,h4,h5,h6,ul,ol,pre,table,blockquote").length;
    if (!semanticCount) return markdownToCleanHtml(sourceText);
    return copy.innerHTML;
  }

  function currentResponseText() {
    return messageText(currentAssistantNode).trim();
  }

  function flashExportStatus(button, message) {
    let state = exportStatusStates.get(button);
    if (!state) {
      state = { children: [...button.childNodes].map((node) => node.cloneNode(true)), timer: 0 };
      exportStatusStates.set(button, state);
    }
    clearTimeout(state.timer);
    button.textContent = message;
    state.timer = setTimeout(() => {
      if (button.isConnected) button.replaceChildren(...state.children.map((node) => node.cloneNode(true)));
      exportStatusStates.delete(button);
    }, 1800);
  }

  async function copyResponseForDocuments(button) {
    const message = currentAssistantNode;
    if (!message) return;
    const html = `<html><body>${cleanResponseHtml(message)}</body></html>`;
    const plain = markdownToPlain(messageText(message));
    try {
      const htmlBlob = new Blob([html], { type: "text/html" });
      const textBlob = new Blob([plain], { type: "text/plain" });
      await navigator.clipboard.write([new ClipboardItem({ "text/html": htmlBlob, "text/plain": textBlob })]);
      flashExportStatus(button, "Copié pour Word/Docs");
    } catch (_error) {
      try {
        await navigator.clipboard.writeText(plain);
        flashExportStatus(button, "Texte copié");
      } catch (_fallbackError) {
        flashExportStatus(button, "Copie bloquée");
      }
    }
  }

  function printResponseAsPdf(button) {
    const message = currentAssistantNode;
    if (!message) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      flashExportStatus(button, "Fenêtre bloquée");
      return;
    }
    const html = cleanResponseHtml(message);
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Export MePrompt</title><style>body{font:11pt/1.55 Arial,sans-serif;color:#202020;max-width:850px;margin:36px auto;padding:0 24px}h1,h2,h3{margin:1.2em 0 .5em}table{border-collapse:collapse;width:100%;margin:1em 0}th,td{border:1px solid #aaa;padding:6px 8px;text-align:left}th{background:#f1f1f1}pre{white-space:pre-wrap;background:#f6f6f6;padding:12px;border-radius:4px}code{font-family:Consolas,monospace}blockquote{border-left:3px solid #aaa;margin-left:0;padding-left:14px;color:#444}@media print{body{margin:0 auto}}</style></head><body>${html}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
    flashExportStatus(button, "Prêt à imprimer");
  }

  function csvEscape(value) {
    return `"${String(value).replaceAll('"', '""')}"`;
  }

  function tablesFromResponse(message) {
    const htmlTables = [...message.querySelectorAll("table")].map((table) => [...table.querySelectorAll("tr")].map((row) => [...row.querySelectorAll("th,td")].map((cell) => (cell.innerText || cell.textContent || "").trim()))).filter((rows) => rows.length);
    if (htmlTables.length) return htmlTables;
    const lines = (message.innerText || message.textContent || "").split(/\r?\n/);
    const tables = [];
    for (let index = 0; index < lines.length;) {
      if (!/^\s*\|.*\|\s*$/.test(lines[index]) || index + 1 >= lines.length || !/^\s*\|?\s*:?-{3,}/.test(lines[index + 1])) { index += 1; continue; }
      const rows = [lines[index++]];
      index += 1;
      while (index < lines.length && /^\s*\|.*\|\s*$/.test(lines[index])) rows.push(lines[index++]);
      tables.push(rows.map((line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim())));
    }
    return tables;
  }

  function downloadResponseTables(button) {
    if (!currentAssistantNode) return;
    const tables = tablesFromResponse(currentAssistantNode);
    if (!tables.length) return;
    const csv = `\uFEFF${tables.map((rows, index) => [[`Tableau ${index + 1}`], ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n")).join("\r\n\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "meprompt-tableaux.csv";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flashExportStatus(button, "CSV téléchargé");
  }

  function createResponseExportBar(message) {
    const bar = document.createElement("div");
    bar.className = "ap-message-export-toolbar";
    bar.setAttribute("data-meprompt-export", "true");
    const pdf = make("button", "ap-export-button", "");
    pdf.append(MePromptIcons.create("file", 13), document.createTextNode("PDF propre"));
    pdf.type = "button";
    pdf.addEventListener("click", () => { currentAssistantNode = message; printResponseAsPdf(pdf); });
    const csv = make("button", "ap-export-button", "");
    csv.classList.add("ap-export-csv-button");
    csv.append(MePromptIcons.create("download", 13), document.createTextNode("Télécharger CSV"));
    csv.type = "button";
    csv.addEventListener("click", () => { currentAssistantNode = message; downloadResponseTables(csv); });
    bar.append(pdf, csv);
    return bar;
  }

  function isResponseActionButton(button) {
    if (button.closest(`#${ROOT_ID}, pre, code, .ap-message-export-toolbar, .ap-native-response-actions`)) return false;
    const label = [
      button.getAttribute("aria-label"),
      button.getAttribute("title"),
      button.getAttribute("data-testid"),
      button.getAttribute("data-state"),
      button.textContent,
    ].filter(Boolean).join(" ").toLowerCase();
    return /thumb|like|dislike|good[-_ ]response|bad[-_ ]response|feedback|aimer|pouce|more[-_ ]actions|more options|plus d['’]options|autres actions|ellipsis|menu|cop(y|ier)|regenerate|retry|share|partager|report|actions/i.test(label);
  }

  function findNativeResponseActionGroup(message) {
    if (!(message instanceof HTMLElement)) return null;
    const platformGroup = globalThis.MePromptPlatforms?.findActionGroupForHost(message, ROOT_ID);
    if (platformGroup) return platformGroup;

    let responseRoot = message;
    for (let level = 0; level < 4 && responseRoot?.parentElement; level += 1) {
      const buttons = [...responseRoot.querySelectorAll("button, [role='button']")].filter(isResponseActionButton);
      if (buttons.length >= 2) {
        for (let candidate = buttons[0].parentElement; candidate && candidate !== responseRoot; candidate = candidate.parentElement) {
          if (buttons.filter((button) => candidate.contains(button)).length >= 2) return candidate;
        }
      }
      responseRoot = responseRoot.parentElement;
    }
    return null;
  }

  function createNativeResponseActions(message) {
    const actions = document.createElement("div");
    actions.className = "ap-native-response-actions";
    actions.dataset.mepromptUi = "true";

    const basket = make("button", "ap-native-response-action", "");
    basket.type = "button";
    basket.append(MePromptIcons.create("plus", 13), document.createTextNode("Ajouter au panier"));
    basket.addEventListener("click", () => {
      currentAssistantNode = message;
      addCurrentResponseToBasket().then(() => flashExportStatus(basket, "Ajouté au panier"))
        .catch((error) => flashExportStatus(basket, error.message || "Ajout au panier impossible"));
    });

    const summarize = make("button", "ap-native-response-action", "");
    summarize.type = "button";
    summarize.append(MePromptIcons.create("file", 13), document.createTextNode("Résumer & relancer"));
    summarize.addEventListener("click", () => {
      currentAssistantNode = message;
      summarizeConversation();
    });

    const refine = make("button", "ap-native-response-action", "");
    refine.type = "button";
    refine.append(MePromptIcons.create("wand", 13), document.createTextNode("Ajuster la réponse"));
    refine.addEventListener("click", () => openRefineOptions(message));

    const copy = make("button", "ap-native-response-action", "");
    copy.type = "button";
    copy.append(MePromptIcons.create("copy", 13), document.createTextNode("Copier Word/Docs"));
    copy.setAttribute("aria-label", "Copier cette réponse pour Word ou Google Docs");
    copy.addEventListener("click", () => {
      currentAssistantNode = message;
      copyResponseForDocuments(copy);
    });

    const critic = make("button", "ap-native-response-action", "");
    critic.type = "button";
    critic.append(MePromptIcons.create("shield", 13), document.createTextNode("Avocat du diable"));
    critic.addEventListener("click", () => openCritiqueForResponse(message));

    actions.append(basket, summarize, refine, copy, critic);
    return actions;
  }

  function syncNativeResponseActions(messages) {
    const isModalOpen = Boolean(root.querySelector(".ap-overlay"));
    const assistantEntries = messages.filter((entry) => entry.speaker === "Assistant");
    const activeBars = new Set();
    assistantEntries.forEach(({ node, fallback }) => {
      let actions = assistantActionBars.get(node);
      if (!actions) {
        const inlineExisting = node.querySelector(":scope > .ap-native-response-actions");
        actions = inlineExisting || createNativeResponseActions(node);
        assistantActionBars.set(node, actions);
      }
      const nativeGroup = fallback ? null : findNativeResponseActionGroup(node);
      const target = nativeGroup || node;
      target.querySelectorAll(":scope > .ap-native-response-actions").forEach((bar) => {
        if (bar !== actions) bar.remove();
      });
      if (actions.parentElement !== target) target.append(actions);
      actions.hidden = isModalOpen;
      activeBars.add(actions);
    });
    document.querySelectorAll(".ap-native-response-actions").forEach((bar) => {
      if (!activeBars.has(bar)) bar.remove();
    });
  }

  async function openCritiqueForResponse(message) {
    const answer = messageText(message).trim().slice(0, 7000);
    const conversationMessages = findConversationMessages();
    const responseIndex = conversationMessages.findIndex((entry) => entry.node === message);
    const precedingMessages = responseIndex < 0 ? conversationMessages : conversationMessages.slice(0, responseIndex);
    const previousQuestion = precedingMessages.filter((entry) => entry.speaker === "Utilisateur").at(-1)?.text.slice(0, 3000) || "";
    draftForModal = `Évalue de façon critique cette réponse d'IA${previousQuestion ? ` à la demande suivante :\n${previousQuestion}` : ""}.\n\nRéponse à examiner :\n${answer}`;
    lastDraft = draftForModal;
    activeEditor = findEditor();
    selectedSkillId = "auto";
    detectedSkillId = "auto";
    activeMode = "turbo";
    devilsAdvocateChoice = true;
    antiHallucinationChoice = true;
    generateVariantsChoice = false;
    languageChoice = "same";
    includePageContext = false;
    includeWebSearch = false;
    currentWebResults = [];
    variableValues = {};
    optimizationId = crypto.randomUUID();
    activeTab = "optimize";
    try {
      await loadLocalData();
      devilsAdvocateChoice = true;
      antiHallucinationChoice = true;
      const body = showModal();
      renderOptimizer(body);
    } catch (_error) {
      const body = showModal();
      showError(body, "Impossible d’ouvrir le mode de critique.");
    }
  }

  function syncMessageExportBars(messages) {
    const isModalOpen = Boolean(root.querySelector(".ap-overlay"));
    messages.filter((entry) => entry.speaker === "Assistant").forEach(({ node }) => {
      let bar = node.querySelector(":scope > .ap-message-export-toolbar");
      if (!bar) {
        bar = createResponseExportBar(node);
        node.append(bar);
      }
      bar.hidden = isModalOpen;
      const csv = bar.querySelector(".ap-export-csv-button");
      if (csv) csv.hidden = tablesFromResponse(node).length === 0;
    });
  }

  function assistantFingerprint(node) {
    const text = messageText(node).trim();
    return text ? `${text.length}:${text.slice(-120)}` : "";
  }

  function restoreSecretsInResponses() {
    if (!privacyMap.size) return;
    const tokens = [...privacyMap.entries()].map(([original, token]) => [token, original]);
    findConversationMessages().filter((entry) => entry.speaker === "Assistant").forEach(({ node }) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach((textNode) => {
        let value = textNode.nodeValue || "";
        tokens.forEach(([token, original]) => {
          if (value.includes(token)) value = value.replaceAll(token, original);
        });
        if (value !== textNode.nodeValue) textNode.nodeValue = value;
      });
    });
  }

  function isAssistantStreaming() {
    const platformStops = globalThis.MePromptPlatforms?.findStopSelectorsForHost() || [];
    const selectors = [
      ...platformStops,
      "button[data-testid='stop-button']",
      "button[aria-label*='Stop Response' i]",
      "button[aria-label*='Stop generating' i]",
      "button[aria-label*='Arrêter la' i]",
      "button[aria-label='Stop' i]",
      "button[aria-label='Arrêter' i]",
      "[role='button'][aria-label='Stop' i]",
      ".ds-icon-button[class*='stop' i]",
    ];
    const stopCandidates = [...document.querySelectorAll(selectors.join(","))];
    return stopCandidates.some((stopButton) => {
      if (!(stopButton instanceof HTMLElement) || stopButton.closest(`#${ROOT_ID}`)) return false;
      if (stopButton.hasAttribute("disabled") || stopButton.getAttribute("aria-disabled") === "true") return false;
      const rect = stopButton.getBoundingClientRect();
      const style = getComputedStyle(stopButton);
      return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
    });
  }

  function handlePageMutations(records) {
    const relevantRecords = records.filter((record) => {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (target?.closest(`#${ROOT_ID}, .ap-message-export-toolbar, .ap-native-response-actions`)) return false;
      if (target?.closest("textarea, input, [contenteditable='true'], [role='textbox']")) return false;
      const changedElements = [...record.addedNodes, ...record.removedNodes].filter((node) => node instanceof Element);
      return !changedElements.length || !changedElements.every((node) => node.matches("[data-meprompt-ui], .ap-message-export-toolbar, .ap-native-response-actions") || node.closest(`#${ROOT_ID}`));
    });
    if (!relevantRecords.length) return;

    clearTimeout(pageMutationTimer);
    const settlePageChanges = () => {
      if (isAssistantStreaming()) {
        syncFloatingChatOutline(findConversationMessages());
        pageMutationTimer = window.setTimeout(settlePageChanges, 600);
        return;
      }
      pageMutationTimer = 0;
      fallbackMessageCacheAt = 0;
      syncResponseTools();
      if (privacyMap.size) restoreSecretsInResponses();
    };
    pageMutationTimer = window.setTimeout(settlePageChanges, 700);
  }

  function handleEditorMutations(records) {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (!(node instanceof Element)) return;
      if (node.shadowRoot) observeOpenRoots(node.shadowRoot);
      node.querySelectorAll("*").forEach((child) => {
        if (child.shadowRoot) observeOpenRoots(child.shadowRoot);
      });
    }));
    if (root.querySelector(".ap-overlay")) return;
    if (activeEditor?.isConnected && location.pathname === lastDraftRoute) return;
    if (editorMutationTimer) return;
    editorMutationTimer = window.setTimeout(() => {
      editorMutationTimer = 0;
      syncTrigger();
      if (privacyMap.size) restoreSecretsInResponses();
    }, 180);
  }

  function editorForSendTarget(target) {
    if (target instanceof Element && target.closest(`#${ROOT_ID}`)) return null;
    const form = target instanceof Element ? target.closest("form") : null;
    if (form) {
      const editor = form.querySelector("textarea, [contenteditable='true'], [role='textbox'], input[type='text']");
      if (editor instanceof HTMLElement && editor.isConnected) return editor;
    }
    return findEditor();
  }

  function prepareEditorForSend(editor) {
    if (!editor) return;
    const text = readEditorText(editor);
    const safeText = anonymizeText(text);
    suppressDraftSaveUntil = Date.now() + 1500;
    if (safeText !== text) insertEditorText(editor, safeText);
    clearSavedDraft().catch(() => {});
  }

  function looksLikeSendButton(target) {
    if (!(target instanceof Element)) return false;
    const button = target.closest("button, [role='button'], input[type='submit']");
    if (!button || button.closest(`#${ROOT_ID}`)) return false;
    const label = `${button.getAttribute("aria-label") || ""} ${button.getAttribute("data-testid") || ""} ${button.getAttribute("title") || ""} ${button.textContent || ""}`;
    return /send|submit|generate|envoyer|générer|создать|отправить|发送|送信/i.test(label);
  }

  function installLocalProtections() {
    document.addEventListener("input", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || target.closest(`#${ROOT_ID}`)) return;
      const editor = findEditor();
      if (editor && (target === editor || editor.contains(target))) saveDraftSoon(editor);
    }, true);

    document.addEventListener("click", (event) => {
      if (!looksLikeSendButton(event.target)) return;
      prepareEditorForSend(editorForSendTarget(event.target));
    }, true);

    document.addEventListener("submit", (event) => {
      prepareEditorForSend(editorForSendTarget(event.target));
    }, true);

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.shiftKey || event.isComposing || !(event.target instanceof HTMLElement)) return;
      const editor = findEditor();
      if (editor && (event.target === editor || editor.contains(event.target))) {
        prepareEditorForSend(editor);
        setTimeout(() => {
          if (!readEditorText(editor).trim()) clearSavedDraft().catch(() => {});
        }, 500);
      }
    }, true);
  }

  function positionResponseTrigger(button, message, offset) {
    const rect = message.getBoundingClientRect();
    const desiredTop = rect.bottom + offset;
    const top = desiredTop <= window.innerHeight - button.offsetHeight - 8
      ? Math.max(8, desiredTop)
      : Math.max(8, rect.top - offset - button.offsetHeight);
    const left = Math.max(8, Math.min(window.innerWidth - button.offsetWidth - 8, rect.left));
    button.style.top = `${top}px`;
    button.style.left = `${left}px`;
  }

  function assignTurnId(node) {
    if (!(node instanceof HTMLElement)) return "";
    let turnId = node.dataset.mpTurnId || turnElementIds.get(node);
    if (!turnId) {
      turnIdSequence += 1;
      turnId = `mp-turn-${turnIdSequence}`;
      turnElementIds.set(node, turnId);
    }
    if (node.dataset.mpTurnId !== turnId) node.dataset.mpTurnId = turnId;
    return turnId;
  }

  function outlineStoreKey() {
    return `${location.origin}${location.pathname}${location.search}`.slice(0, 700);
  }

  function extractNativeTurnMeta(node, speaker) {
    if (!(node instanceof HTMLElement)) return { nativeId: "", orderHint: null };
    const turnEl = node.closest("article[data-testid^='conversation-turn-'], div[data-testid^='conversation-turn-'], [data-message-id], [data-turn-id]");
    const testId = turnEl?.getAttribute("data-testid") || "";
    const turnMatch = testId.match(/^conversation-turn-(\d+)$/);
    const orderHint = turnMatch ? Number(turnMatch[1]) : null;
    const rawId = node.getAttribute("data-message-id")
      || node.getAttribute("data-turn-id")
      || turnEl?.getAttribute("data-message-id")
      || turnEl?.getAttribute("data-turn-id")
      || (turnMatch ? testId : "");
    return {
      nativeId: rawId ? `${speaker}:${rawId}` : "",
      orderHint,
    };
  }

  function findChatScrollContainer() {
    const sample = outlineStore.items.find((item) => item.node?.isConnected)?.node
      || document.querySelector("[role='main'], main");
    let cursor = sample instanceof HTMLElement ? sample : null;
    while (cursor && cursor !== document.body && cursor !== document.documentElement) {
      const style = getComputedStyle(cursor);
      if ((style.overflowY === "auto" || style.overflowY === "scroll") && cursor.scrollHeight > cursor.clientHeight + 40) {
        return cursor;
      }
      cursor = cursor.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  function mergeOutlineStore(scannedEntries) {
    const key = outlineStoreKey();
    if (outlineStore.key !== key) {
      outlineStore = { key, items: [] };
      activeOutlineTurnId = "";
      lastFloatingOutlineSignature = "";
    }

    const structured = (scannedEntries || []).filter(
      (entry) => !entry.fallback && entry.node instanceof HTMLElement && entry.node.isConnected && entry.text?.trim(),
    );
    if (!structured.length) return outlineStore.items;

    const sigCounts = new Map();
    const incoming = structured.map((entry) => {
      const normalized = entry.text.replace(/\s+/g, " ").trim();
      const baseSig = `${entry.speaker}:${normalized.slice(0, 140)}`;
      const occ = sigCounts.get(baseSig) || 0;
      sigCounts.set(baseSig, occ + 1);
      const { nativeId, orderHint } = extractNativeTurnMeta(entry.node, entry.speaker);
      return {
        node: entry.node,
        speaker: entry.speaker,
        text: entry.text,
        normalized,
        prefix: normalized.slice(0, 48),
        nativeId,
        orderHint,
        textKey: `${baseSig}#${occ}`,
        turnId: assignTurnId(entry.node),
        stableId: stableMessageId(entry.node, entry.speaker),
        title: formatOutlineTitle(entry.text),
        fullText: normalized.slice(0, 600),
      };
    }).filter((item) => item.title);

    if (!incoming.length) return outlineStore.items;

    const existing = outlineStore.items;
    if (!existing.length) {
      outlineStore.items = incoming;
      return outlineStore.items;
    }

    const claimedOld = new Set();
    const matchOldIndex = (inc) => {
      let idx = existing.findIndex((old, i) => !claimedOld.has(i) && old.node === inc.node);
      if (idx >= 0) return idx;
      if (inc.nativeId) {
        idx = existing.findIndex((old, i) => !claimedOld.has(i) && old.nativeId === inc.nativeId);
        if (idx >= 0) return idx;
      }
      idx = existing.findIndex((old, i) => !claimedOld.has(i) && old.textKey === inc.textKey);
      if (idx >= 0) return idx;
      if (inc.prefix.length >= 16) {
        idx = existing.findIndex((old, i) => (
          !claimedOld.has(i)
          && old.speaker === inc.speaker
          && old.prefix.length >= 16
          && (inc.normalized.startsWith(old.prefix) || old.normalized.startsWith(inc.prefix))
        ));
        if (idx >= 0) return idx;
      }
      return -1;
    };

    const matchedPairs = incoming.map((inc) => {
      const oldIdx = matchOldIndex(inc);
      if (oldIdx >= 0) claimedOld.add(oldIdx);
      return { inc, oldIdx };
    });

    const mergeInto = (oldItem, inc) => {
      oldItem.node = inc.node;
      oldItem.text = inc.text;
      oldItem.normalized = inc.normalized;
      oldItem.prefix = inc.prefix;
      oldItem.title = inc.title;
      oldItem.fullText = inc.fullText;
      if (inc.nativeId) oldItem.nativeId = inc.nativeId;
      if (inc.orderHint !== null) oldItem.orderHint = inc.orderHint;
      if (inc.node.dataset.mpTurnId !== oldItem.turnId) inc.node.dataset.mpTurnId = oldItem.turnId;
      return oldItem;
    };

    const hasAnyAnchor = matchedPairs.some((pair) => pair.oldIdx >= 0);
    if (!hasAnyAnchor) {
      const incOrder = incoming[0]?.orderHint;
      const oldOrder = existing[0]?.orderHint;
      let prepend = false;
      if (incOrder !== null && oldOrder !== null && incOrder !== oldOrder) {
        prepend = incOrder < oldOrder;
      } else {
        const scroller = findChatScrollContainer();
        const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
        prepend = (scroller.scrollTop / maxScroll) < 0.35;
      }
      outlineStore.items = prepend ? [...incoming, ...existing] : [...existing, ...incoming];
      return outlineStore.items;
    }

    // Anchor-based merge preserves unmounted cached entries before, between, and after live anchors.
    const merged = [];
    let oldCursor = 0;
    let pendingNew = [];

    matchedPairs.forEach(({ inc, oldIdx }) => {
      if (oldIdx < 0) {
        pendingNew.push(inc);
        return;
      }
      if (oldIdx >= oldCursor) {
        while (oldCursor < oldIdx) {
          merged.push(existing[oldCursor]);
          oldCursor += 1;
        }
        if (pendingNew.length) {
          merged.push(...pendingNew);
          pendingNew = [];
        }
        merged.push(mergeInto(existing[oldIdx], inc));
        oldCursor = oldIdx + 1;
      } else {
        // Out-of-order match: update in place when already merged, or flush pending.
        mergeInto(existing[oldIdx], inc);
        if (pendingNew.length) {
          merged.push(...pendingNew);
          pendingNew = [];
        }
      }
    });

    while (oldCursor < existing.length) {
      merged.push(existing[oldCursor]);
      oldCursor += 1;
    }
    if (pendingNew.length) merged.push(...pendingNew);

    outlineStore.items = merged;
    return outlineStore.items;
  }

  function formatOutlineTitle(text) {
    const firstLine = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .find(Boolean) || "";
    if (!firstLine) return "";
    return firstLine.length > 96 ? `${firstLine.slice(0, 95).trimEnd()}…` : firstLine;
  }

  function flashConversationNode(target, resolvedId) {
    if (!(target instanceof HTMLElement)) return;
    activeOutlineTurnId = resolvedId;
    if (lastFlashedTurnNode && lastFlashedTurnNode !== target) {
      lastFlashedTurnNode.classList.remove("ap-turn-flash");
    }
    clearTimeout(turnFlashTimer);
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.classList.remove("ap-turn-flash");
    void target.offsetWidth;
    target.classList.add("ap-turn-flash");
    lastFlashedTurnNode = target;
    turnFlashTimer = window.setTimeout(() => {
      target.classList.remove("ap-turn-flash");
      if (lastFlashedTurnNode === target) lastFlashedTurnNode = null;
    }, 1500);
    updateFloatingOutlineCurrent(resolvedId);
  }

  function updateFloatingOutlineCurrent(resolvedId) {
    if (!floatingOutlineEl) return;
    floatingOutlineEl.querySelectorAll(".ap-floating-outline-item").forEach((item) => {
      item.setAttribute("aria-current", String(item.dataset.targetId === resolvedId));
    });
  }

  function jumpToConversationNode(node, turnId = "", itemIndex = -1, totalItems = 0) {
    const target = node?.isConnected
      ? node
      : (turnId ? document.querySelector(`[data-mp-turn-id="${CSS.escape(turnId)}"]`) : null);
    if (target instanceof HTMLElement) {
      flashConversationNode(target, turnId || assignTurnId(target));
      return;
    }
    // Cached turn temporarily virtualized out of DOM: scroll toward estimated position, then re-scan.
    if (itemIndex >= 0 && totalItems > 1) {
      const scroller = findChatScrollContainer();
      const ratio = Math.max(0, Math.min(1, itemIndex / (totalItems - 1)));
      const targetTop = ratio * Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      scroller.scrollTo({ top: targetTop, behavior: "smooth" });
      window.setTimeout(() => {
        const merged = mergeOutlineStore(findConversationMessages());
        const found = merged.find((entry) => entry.turnId === turnId);
        if (found?.node?.isConnected) {
          flashConversationNode(found.node, found.turnId);
        } else {
          activeOutlineTurnId = turnId;
          updateFloatingOutlineCurrent(turnId);
        }
      }, 450);
    }
  }

  function updateActiveOutlineOnScroll() {
    if (!floatingOutlineEl || floatingOutlineEl.hidden || floatingOutlineCollapsed) return;
    const viewportMid = window.innerHeight * 0.42;
    let bestItem = null;
    let bestDist = Infinity;
    outlineStore.items.forEach((item) => {
      if (!item.node?.isConnected) return;
      if (floatingOutlineFilter === "questions" && item.speaker !== "Utilisateur") return;
      const rect = item.node.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return;
      const center = rect.top + rect.height / 2;
      const dist = Math.abs(center - viewportMid);
      if (dist < bestDist) {
        bestDist = dist;
        bestItem = item;
      }
    });
    if (bestItem && bestItem.turnId !== activeOutlineTurnId) {
      activeOutlineTurnId = bestItem.turnId;
      updateFloatingOutlineCurrent(bestItem.turnId);
    }
  }

  function ensureFloatingOutlineElement() {
    if (floatingOutlineEl?.isConnected) return floatingOutlineEl;
    const box = make("aside", "ap-floating-outline");
    box.id = "mp-chat-outline";
    box.dataset.mepromptUi = "true";
    box.setAttribute("aria-label", "Sommaire rapide de la conversation");
    box.hidden = true;
    root.append(box);
    floatingOutlineEl = box;
    return box;
  }

  function syncFloatingChatOutline(conversationMessages) {
    const box = ensureFloatingOutlineElement();
    const isModalOpen = Boolean(root.querySelector(".ap-overlay"));
    if (isModalOpen) {
      box.hidden = true;
      return;
    }
    const structured = mergeOutlineStore(conversationMessages);
    const questions = structured.filter((entry) => entry.speaker === "Utilisateur");
    const showAll = floatingOutlineFilter === "all" || (!questions.length && structured.length > 0);
    const sourceItems = showAll ? structured : questions;
    if (!sourceItems.length) {
      box.hidden = true;
      lastFloatingOutlineSignature = "";
      return;
    }

    const key = conversationKey();
    const pins = new Set(Array.isArray(chatBookmarks[key]) ? chatBookmarks[key] : []);
    const entries = sourceItems.map((entry, idx) => ({
      ...entry,
      index: idx + 1,
      pinned: pins.has(entry.stableId),
    }));

    const signature = `${floatingOutlineCollapsed}|${showAll ? "all" : "q"}|${entries.map((item) => `${item.turnId}:${item.pinned ? 1 : 0}:${item.title}`).join("\n")}`;
    box.hidden = false;
    box.classList.toggle("ap-collapsed", floatingOutlineCollapsed);
    if (signature === lastFloatingOutlineSignature && box.childElementCount > 0) {
      updateFloatingOutlineCurrent(activeOutlineTurnId);
      return;
    }
    lastFloatingOutlineSignature = signature;

    const prevList = box.querySelector(".ap-floating-outline-list");
    const prevScrollTop = prevList ? prevList.scrollTop : 0;

    const header = make("div", "ap-floating-outline-header");
    const toggleBtn = make("button", "ap-floating-outline-toggle");
    toggleBtn.type = "button";
    toggleBtn.setAttribute("aria-expanded", String(!floatingOutlineCollapsed));
    toggleBtn.title = floatingOutlineCollapsed ? "Afficher le sommaire" : "Réduire le sommaire";
    toggleBtn.append(
      MePromptIcons.create("list", 14),
      document.createTextNode(`Sommaire (${entries.length})`),
    );
    toggleBtn.addEventListener("click", () => {
      floatingOutlineUserToggled = true;
      floatingOutlineCollapsed = !floatingOutlineCollapsed;
      lastFloatingOutlineSignature = "";
      syncFloatingChatOutline(findConversationMessages());
    });
    header.append(toggleBtn);

    if (!floatingOutlineCollapsed) {
      const actions = make("div", "ap-floating-outline-controls");
      if (questions.length > 0 && structured.length > questions.length) {
        const modeBtn = make("button", "ap-floating-outline-filter", showAll ? "Q" : "Tout");
        modeBtn.type = "button";
        modeBtn.title = showAll ? "Afficher uniquement vos questions" : "Afficher questions et réponses";
        modeBtn.addEventListener("click", () => {
          floatingOutlineFilter = showAll ? "questions" : "all";
          lastFloatingOutlineSignature = "";
          syncFloatingChatOutline(findConversationMessages());
        });
        actions.append(modeBtn);
      }
      const openFullBtn = make("button", "ap-floating-outline-icon-btn");
      openFullBtn.type = "button";
      openFullBtn.title = "Ouvrir le sommaire complet (réponses et épingles)";
      openFullBtn.setAttribute("aria-label", "Ouvrir le sommaire complet");
      openFullBtn.append(MePromptIcons.create("arrow", 13));
      openFullBtn.addEventListener("click", () => {
        activeTab = "outline";
        const body = showModal();
        renderChatOutline(body);
      });

      const collapseBtn = make("button", "ap-floating-outline-icon-btn", "−");
      collapseBtn.type = "button";
      collapseBtn.title = "Réduire";
      collapseBtn.setAttribute("aria-label", "Réduire le sommaire");
      collapseBtn.addEventListener("click", () => {
        floatingOutlineUserToggled = true;
        floatingOutlineCollapsed = true;
        lastFloatingOutlineSignature = "";
        syncFloatingChatOutline(findConversationMessages());
      });
      actions.append(openFullBtn, collapseBtn);
      header.append(actions);
    }

    const list = make("div", "ap-floating-outline-list");
    list.hidden = floatingOutlineCollapsed;
    if (!floatingOutlineCollapsed) {
      entries.forEach((item, idx) => {
        const btn = make("button", "ap-floating-outline-item");
        btn.type = "button";
        btn.dataset.targetId = item.turnId;
        btn.title = item.fullText;
        if (item.turnId === activeOutlineTurnId) btn.setAttribute("aria-current", "true");
        const prefix = showAll && item.speaker === "Assistant" ? `${item.index}. IA` : `${item.index}.`;
        const num = make("span", "ap-floating-outline-num", prefix);
        btn.append(num);
        if (item.pinned) btn.append(MePromptIcons.create("pin", 11));
        const label = make("span", "ap-floating-outline-text", item.title);
        btn.append(label);
        btn.addEventListener("click", () => jumpToConversationNode(item.node, item.turnId, idx, entries.length));
        list.append(btn);
      });
    }

    box.replaceChildren(header, list);
    if (!floatingOutlineCollapsed && prevScrollTop > 0) {
      list.scrollTop = prevScrollTop;
    }
  }

  function syncResponseTools() {
    chainTrigger.hidden = true;
    refineTrigger.hidden = true;
    summaryTrigger.hidden = true;
    basketTrigger.hidden = true;
    if (root.querySelector(".ap-overlay")) {
      if (floatingOutlineEl) floatingOutlineEl.hidden = true;
      root.ownerDocument.querySelectorAll(".ap-message-export-toolbar").forEach((toolbar) => { toolbar.hidden = true; });
      root.ownerDocument.querySelectorAll(".ap-native-response-actions").forEach((actions) => { actions.hidden = true; });
      return;
    }
    const conversationMessages = findConversationMessages();
    syncFloatingChatOutline(conversationMessages);
    if (accountPlan !== "pro") {
      root.ownerDocument.querySelectorAll(".ap-message-export-toolbar").forEach((toolbar) => { toolbar.hidden = true; });
      root.ownerDocument.querySelectorAll(".ap-native-response-actions").forEach((actions) => { actions.hidden = true; });
      return;
    }
    syncMessageExportBars(conversationMessages);
    syncNativeResponseActions(conversationMessages);
    const message = conversationMessages.filter((entry) => entry.speaker === "Assistant").at(-1)?.node
      || findLastAssistantMessage()
      || null;
    if (!message) {
      return;
    }
    currentAssistantNode = message;

    if (chainState?.waitingForResponse) {
      const fingerprint = assistantFingerprint(message);
      if (fingerprint && fingerprint !== chainState.lastResponseFingerprint && !isAssistantStreaming()) {
        if (fingerprint === chainState.candidateFingerprint && Date.now() - chainState.candidateSince >= 900) {
          chainState.waitingForResponse = false;
        } else if (fingerprint !== chainState.candidateFingerprint) {
          chainState.candidateFingerprint = fingerprint;
          chainState.candidateSince = Date.now();
          setTimeout(syncResponseTools, 950);
        }
      }
    }
    const hasNext = Boolean(chainState && !chainState.waitingForResponse && chainState.nextIndex < chainState.steps.length);
    chainTrigger.hidden = !hasNext;
    if (hasNext) {
      const nextStep = chainState.steps[chainState.nextIndex];
      chainTrigger.textContent = `Passer à l’étape ${nextStep.id}/3`;
      positionResponseTrigger(chainTrigger, message, 176);
    }
  }

  function readEditorText(editor) {
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) return editor.value;
    return editor.innerText ?? editor.textContent ?? "";
  }

  function insertEditorText(editor, text) {
    if (!editor?.isConnected) throw new Error("La zone de saisie n'est plus disponible.");
    editor.focus();

    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      const prototype = editor instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
      if (setter) setter.call(editor, text);
      else editor.value = text;
      editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      editor.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }

    editor.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    selection?.removeAllRanges();
    selection?.addRange(range);

    let inserted = false;
    try {
      inserted = document.execCommand("insertText", false, text);
    } catch (_error) {
      inserted = false;
    }

    if (!inserted) {
      editor.replaceChildren(document.createTextNode(text));
    }
    editor.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: text,
    }));
    editor.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function updateBasketBadge() {
    const tab = root.querySelector(".ap-tab[data-tab='basket']");
    if (tab) tab.textContent = `Panier (${answerBasket.length})`;
    if (basketTrigger && !basketTrigger.hidden) basketTrigger.textContent = `+ Ajouter au panier (${answerBasket.length})`;
  }

  async function storageGet(keys) {
    const api = typeof browser !== "undefined" ? browser : chrome;
    return api.storage.local.get(keys);
  }

  async function storageSet(values) {
    const api = typeof browser !== "undefined" ? browser : chrome;
    return api.storage.local.set(values);
  }

  function conversationKey() {
    return location.href.slice(0, 700);
  }

  async function loadPrivacySettings(force = false) {
    if (privacySettingsLoaded && !force) return;
    const stored = await storageGet(["apPrivacyShieldEnabled", "apSensitiveTerms", "apChatBookmarks", "apAnswerBasket"]);
    privacyShieldEnabled = stored.apPrivacyShieldEnabled !== false;
    sensitiveTerms = Array.isArray(stored.apSensitiveTerms) ? stored.apSensitiveTerms.filter((term) => typeof term === "string" && term.trim()).slice(0, 100).sort((a, b) => b.length - a.length) : [];
    chatBookmarks = stored.apChatBookmarks && typeof stored.apChatBookmarks === "object" ? stored.apChatBookmarks : {};
    answerBasket = Array.isArray(stored.apAnswerBasket) ? stored.apAnswerBasket.slice(0, 10) : answerBasket;
    updateBasketBadge();
    privacySettingsLoaded = true;
  }

  function getPrivacyToken(value, category) {
    if (privacyMap.has(value)) return privacyMap.get(value);
    privacySequence += 1;
    const token = `[${category}_${privacySequence}]`;
    privacyMap.set(value, token);
    return token;
  }

  function anonymizeText(text) {
    if (accountPlan !== "pro" || !privacyShieldEnabled || typeof text !== "string" || !text) return text;
    let result = text;
    const patterns = [
      { category: "CLE_API", regex: /\b(?:sk-[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{15,})\b/g },
      { category: "EMAIL_MASQUE", regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
      { category: "TELEPHONE_MASQUE", regex: /(?<!\w)(?:\+?\d[\d ().-]{7,}\d)(?!\w)/g },
    ];
    for (const { category, regex } of patterns) {
      result = result.replace(regex, (value) => {
        const digitCount = value.replace(/\D/g, "").length;
        if (category === "TELEPHONE_MASQUE" && (digitCount < 9 || digitCount > 15)) return value;
        return getPrivacyToken(value, category);
      });
    }
    sensitiveTerms.forEach((term) => {
      const value = term.trim();
      if (value.length < 2) return;
      const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const expression = new RegExp(escaped, "gi");
      result = result.replace(expression, (match) => getPrivacyToken(match, "NOM_CONFIDENTIEL"));
    });
    return result;
  }

  async function protectPayload(payload) {
    await loadPrivacySettings(true);
    if (accountPlan !== "pro" || !privacyShieldEnabled) return payload;
    const safe = { ...payload };
    if (typeof safe.draft === "string") safe.draft = anonymizeText(safe.draft);
    if (typeof safe.prompt === "string") safe.prompt = anonymizeText(safe.prompt);
    if (Array.isArray(safe.answers)) safe.answers = safe.answers.map((answer) => ({ ...answer, value: anonymizeText(answer.value) }));
    if (Array.isArray(safe.webContext)) safe.webContext = safe.webContext.map((item) => ({
      ...item,
      title: anonymizeText(item.title || ""),
      url: anonymizeText(item.url || ""),
      snippet: anonymizeText(item.snippet || ""),
    }));
    if (safe.userProfile && typeof safe.userProfile === "object") {
      safe.userProfile = Object.fromEntries(Object.entries(safe.userProfile).map(([key, value]) => [key, anonymizeText(value)]));
    }
    if (typeof safe.styleRules === "string") safe.styleRules = anonymizeText(safe.styleRules);
    if (safe.pageContext?.text) {
      safe.pageContext = {
        ...safe.pageContext,
        title: anonymizeText(safe.pageContext.title || ""),
        url: anonymizeText(safe.pageContext.url || ""),
        text: anonymizeText(safe.pageContext.text),
      };
    }
    return safe;
  }

  function currentDraftStorageKey() {
    return `apDraft:${conversationKey()}`;
  }

  function saveDraftSoon(editor = findEditor()) {
    if (!editor || editor.closest(`#${ROOT_ID}`)) return;
    if (Date.now() < suppressDraftSaveUntil) return;
    const key = currentDraftStorageKey();
    const url = location.href;
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(async () => {
      if (Date.now() < suppressDraftSaveUntil) return;
      try {
        const value = readEditorText(editor).slice(0, 100000);
        const stored = await storageGet(["apUnsavedDrafts"]);
        const drafts = stored.apUnsavedDrafts && typeof stored.apUnsavedDrafts === "object" ? stored.apUnsavedDrafts : {};
        if (value.trim()) drafts[key] = { text: value, updatedAt: Date.now(), url };
        else delete drafts[key];
        const entries = Object.entries(drafts).sort((a, b) => (b[1]?.updatedAt || 0) - (a[1]?.updatedAt || 0)).slice(0, 30);
        await storageSet({ apUnsavedDrafts: Object.fromEntries(entries) });
        currentDraftKey = key;
      } catch (_error) {
        // Un échec de quota de stockage ne doit pas perturber la saisie dans l'IA.
      }
    }, 250);
  }

  async function clearSavedDraft(key = currentDraftStorageKey()) {
    const stored = await storageGet(["apUnsavedDrafts"]);
    const drafts = stored.apUnsavedDrafts && typeof stored.apUnsavedDrafts === "object" ? stored.apUnsavedDrafts : {};
    delete drafts[key];
    await storageSet({ apUnsavedDrafts: drafts });
  }

  async function restoreSavedDraftIfAvailable() {
    const key = currentDraftStorageKey();
    if (dismissedDraftRestoreKeys.has(key)) return;
    const stored = await storageGet(["apUnsavedDrafts"]);
    if (key !== currentDraftStorageKey()) return;
    const draft = stored.apUnsavedDrafts?.[key];
    if (!draft?.text || Date.now() - draft.updatedAt > 30 * 24 * 60 * 60 * 1000) {
      if (draft) await clearSavedDraft(key);
      return;
    }
    const label = make("span", "", "Un brouillon non envoyé a été sauvegardé.");
    const restore = make("button", "ap-restore-button", "Restaurer");
    restore.type = "button";
    restore.addEventListener("click", async () => {
      if (restore.disabled) return;
      const editor = findEditor();
      if (!editor) return;
      restore.disabled = true;
      dismissedDraftRestoreKeys.add(key);
      clearTimeout(draftSaveTimer);
      suppressDraftSaveUntil = Date.now() + 900;
      try {
        insertEditorText(editor, draft.text);
      } catch (_error) {
        restore.disabled = false;
        dismissedDraftRestoreKeys.delete(key);
        suppressDraftSaveUntil = 0;
        return;
      }
      restoreBanner.hidden = true;
      restoreBanner.replaceChildren();
      await clearSavedDraft(key).catch(() => {});
      setTimeout(() => {
        if (Date.now() >= suppressDraftSaveUntil && editor.isConnected && readEditorText(editor).trim()) saveDraftSoon(editor);
      }, 950);
    });
    const dismiss = make("button", "ap-restore-dismiss", "Ignorer");
    dismiss.type = "button";
    dismiss.addEventListener("click", async () => {
      await clearSavedDraft(key);
      restoreBanner.hidden = true;
    });
    restoreBanner.replaceChildren(label, restore, dismiss);
    restoreBanner.hidden = false;
  }

  function stableMessageId(item, speaker) {
    const explicitId = item.getAttribute("data-message-id") || item.getAttribute("data-turn-id") || item.id;
    const text = messageText(item).trim().replace(/\s+/g, " ").slice(0, 180);
    const identity = `${speaker}:${explicitId || text}`;
    let hash = 2166136261;
    for (const char of identity) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return (hash >>> 0).toString(36);
  }

  async function loadLocalData() {
    const stored = await storageGet(["apProfiles", "apActiveProfileId", "apPromptFavorites", "apPromptHistory", "apCapturedPageContext", "apChatBookmarks", "apAnswerBasket", "apResponseDensity", "apAntiHallucination", "apGenerateVariants", "apStyleRules", "apOfflineMode", "apPlan", "apLicenseKey"]);
    accountPlan = stored.apPlan === "pro" ? "pro" : "free";
    licenseKey = typeof stored.apLicenseKey === "string" ? stored.apLicenseKey : "";
    profiles = Array.isArray(stored.apProfiles) ? stored.apProfiles : [];
    favorites = Array.isArray(stored.apPromptFavorites) ? stored.apPromptFavorites : [];
    promptHistory = Array.isArray(stored.apPromptHistory) ? (accountPlan === "pro" ? stored.apPromptHistory : stored.apPromptHistory.slice(0, 10)) : [];
    offlineModeChoice = stored.apOfflineMode === true;
    activeProfileId = typeof stored.apActiveProfileId === "string" ? stored.apActiveProfileId : "";
    capturedPageContext = stored.apCapturedPageContext?.text ? stored.apCapturedPageContext : null;
    chatBookmarks = stored.apChatBookmarks && typeof stored.apChatBookmarks === "object" ? stored.apChatBookmarks : chatBookmarks;
    answerBasket = Array.isArray(stored.apAnswerBasket) ? stored.apAnswerBasket.slice(0, 10) : answerBasket;
    densityChoice = ["concise", "actionable", "detailed"].includes(stored.apResponseDensity) ? stored.apResponseDensity : densityChoice;
    antiHallucinationChoice = stored.apAntiHallucination !== false;
    generateVariantsChoice = stored.apGenerateVariants === true;
    styleRules = typeof stored.apStyleRules === "string" ? stored.apStyleRules.slice(0, 1800) : "";
    updateBasketBadge();
    if (editingProfileId === null || (editingProfileId && !profiles.some((profile) => profile.id === editingProfileId))) {
      editingProfileId = activeProfileId;
    }
  }

  async function recordPromptHistory(prompt, skillId) {
    const text = String(prompt || "").trim();
    if (!text) return;
    const stored = await storageGet("apPromptHistory");
    const history = Array.isArray(stored.apPromptHistory) ? stored.apPromptHistory : [];
    const exactMatch = history.find((item) => item.prompt === text);
    const item = {
      id: exactMatch?.id || crypto.randomUUID(),
      name: text.split(/\r?\n/).find((line) => line.trim())?.replace(/^\[[^\]]+\]\s*/, "").slice(0, 80) || "Prompt généré",
      prompt: text.slice(0, 30000),
      skillId: SKILL_META[skillId] ? skillId : "auto",
      createdAt: new Date().toISOString(),
      site: location.hostname,
    };
    promptHistory = [item, ...history.filter((entry) => entry.id !== item.id && entry.prompt !== text)];
    if (accountPlan !== "pro") promptHistory = promptHistory.slice(0, 10);
    await storageSet({ apPromptHistory: promptHistory });
  }

  function showModal() {
    closeModal();
    const overlay = make("div", "ap-overlay");
    overlay.setAttribute("role", "presentation");
    const dialog = make("section", "ap-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "ap-title");

    const header = make("header", "ap-header");
    const titleGroup = make("div", "ap-title-group");
    const eyebrow = make("div", "ap-eyebrow", "");
    eyebrow.append(MePromptIcons.create("sparkles", 13), document.createTextNode("ATELIER DE PROMPTS"));
    titleGroup.append(eyebrow);
    const title = make("h2", "ap-title", "Rendons votre demande plus claire");
    title.id = "ap-title";
    titleGroup.append(title);
    const close = make("button", "ap-close", "");
    close.append(MePromptIcons.create("x", 18));
    close.type = "button";
    close.setAttribute("aria-label", "Fermer");
    close.addEventListener("click", closeModal);
    header.append(titleGroup, close);

    const body = make("div", "ap-body");
    const tabs = make("nav", "ap-tabs");
    tabs.setAttribute("aria-label", "Sections MePrompt");
    [
      ["optimize", "Optimiser", "wand"],
      ["favorites", "Prompts", "folder"],
      ["profiles", "Profils", "user"],
      ["outline", "Sommaire", "list"],
      ["basket", `Panier (${answerBasket.length})`, "basket"],
    ].forEach(([id, label, iconName]) => {
      const tab = make("button", "ap-tab", "");
      tab.append(MePromptIcons.create(iconName, 15), document.createTextNode(label));
      tab.type = "button";
      tab.dataset.tab = id;
      tab.setAttribute("aria-selected", String(activeTab === id));
      tab.addEventListener("click", () => selectTab(id));
      tabs.append(tab);
    });
    const skillNav = make("nav", "ap-skill-pills");
    skillNav.setAttribute("aria-label", "Skills métiers");
    Object.entries(SKILL_META).forEach(([id, skill]) => {
      const pill = make("button", "ap-skill-pill", "");
      pill.append(MePromptIcons.create(SKILL_LUCIDE[id] || "sparkles", 14), document.createTextNode(skill.name));
      pill.type = "button";
      pill.dataset.skill = id;
      pill.setAttribute("aria-pressed", String((selectedSkillId === "auto" ? detectedSkillId : selectedSkillId) === id));
      if (accountPlan !== "pro" && id !== "auto") {
        pill.disabled = true;
        pill.title = "Skill réservé à MePrompt Pro — activez une clé Pro depuis le panneau latéral.";
      }
      pill.addEventListener("click", () => selectSkill(id));
      skillNav.append(pill);
    });
    dialog.append(header, tabs, skillNav, body);
    overlay.append(dialog);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay && !requestInProgress) closeModal();
    });
    root.append(overlay);
    modalBody = body;
    modalSkillNav = skillNav;
    close.focus();
    return body;
  }

  let modalSkillNav = null;

  function selectSkill(id) {
    if (requestInProgress || modalBody?.querySelector(".ap-questions, .ap-preview-text")) return;
    if (accountPlan !== "pro" && id !== "auto") return;
    selectedSkillId = id;
    detectedSkillId = id === "auto" ? "auto" : id;
    if (id === "auto") languageChoice = looksLikeCreativePrompt(draftForModal) ? "en" : "same";
    else if (id === "graphiste" || id === "cineaste") languageChoice = "en";
    else if (id !== "auto") languageChoice = "same";
    updateSkillPills();
    const checkbox = modalBody?.querySelector(".ap-language-checkbox");
    if (checkbox) checkbox.checked = languageChoice === "en";
  }

  function updateSkillPills() {
    const highlighted = selectedSkillId === "auto" ? detectedSkillId : selectedSkillId;
    const locked = requestInProgress || Boolean(modalBody?.querySelector(".ap-questions, .ap-preview-text"));
    modalSkillNav?.querySelectorAll(".ap-skill-pill").forEach((pill) => {
      pill.setAttribute("aria-pressed", String(highlighted === pill.dataset.skill));
      pill.disabled = locked || (accountPlan !== "pro" && pill.dataset.skill !== "auto");
    });
  }

  function looksLikeCreativePrompt(text) {
    return /\b(affiche|poster|flyer|logo|illustration|illustration|dessin|image|visual|visuel|design|artwork|photo|vidéo|video|film|movie|clip|cinematic|caméra|camera|travelling|sora|kling|runway|veo|midjourney|flux|dall-e|canva)\b/i.test(text || "");
  }

  async function selectTab(id) {
    activeTab = id;
    root.querySelectorAll(".ap-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === id)));
    if (!modalBody) return;
    if (id === "profiles") renderProfiles(modalBody);
    else if (id === "favorites") renderFavorites(modalBody);
    else if (id === "outline") renderChatOutline(modalBody);
    else if (id === "basket") renderAnswerBasket(modalBody);
    else renderOptimizer(modalBody);
  }

  function closeModal() {
    root.querySelector(".ap-overlay")?.remove();
    modalBody = null;
    modalSkillNav = null;
    syncTrigger();
    syncResponseTools();
  }

  function setBusy(body, message = "Analyse du brouillon…") {
    body.replaceChildren();
    const loading = make("div", "ap-loading");
    loading.append(make("span", "ap-spinner"), make("span", "ap-loading-text", message));
    body.append(loading);
  }

  function sendRuntimeMessage(message) {
    return new Promise((resolve, reject) => {
      const runtime = typeof browser !== "undefined" ? browser : chrome;
      if (typeof browser !== "undefined") {
        runtime.runtime.sendMessage(message).then(resolve, () => reject(new Error("Connexion à l'extension impossible. Rechargez la page et réessayez.")));
      } else {
        runtime.runtime.sendMessage(message, (result) => {
          if (runtime.runtime.lastError) reject(new Error("Connexion à l'extension impossible. Rechargez la page et réessayez."));
          else resolve(result);
        });
      }
    });
  }

  async function captureWebResults(query) {
    await loadPrivacySettings(true);
    const response = await sendRuntimeMessage({ type: "MEPROMPT_WEB_SEARCH", query: anonymizeText(query).slice(0, 300) });
    if (!response?.ok || !Array.isArray(response.results)) throw new Error(response?.error || "La recherche web n'a pas fourni de résultats.");
    return response.results;
  }

  async function transferPromptToAI(target, prompt) {
    await loadPrivacySettings(true);
    const safePrompt = anonymizeText(prompt);
    const privacyEntries = [...privacyMap.entries()].filter(([original, token]) => safePrompt.includes(token) && original.length <= 500 && token.length <= 80).slice(0, 50);
    const response = await sendRuntimeMessage({ type: "MEPROMPT_TRANSFER", target, prompt: safePrompt, privacyEntries });
    if (!response?.ok) throw new Error(response?.error || "Le transfert vers l'IA cible a échoué.");
    return response;
  }

  async function callBackend(payload, type = "MEPROMPT_OPTIMIZE") {
    const response = await new Promise((resolve, reject) => {
      const runtime = typeof browser !== "undefined" ? browser : chrome;
      const message = { type, payload };
      if (typeof browser !== "undefined") {
        runtime.runtime.sendMessage(message).then(resolve, () => {
          reject(new Error("Connexion à l'extension impossible. Rechargez la page et réessayez."));
        });
      } else {
        runtime.runtime.sendMessage(message, (result) => {
          const error = runtime.runtime.lastError;
          if (error) {
            reject(new Error("Connexion à l'extension impossible. Rechargez la page et réessayez."));
            return;
          }
          resolve(result);
        });
      }
    });

    if (!response?.ok) throw new Error(response?.error || "Une erreur réseau est survenue.");
    return response.data;
  }

  async function summarizeConversation() {
    let transcript = getConversationTranscript();
    if (transcript.length > 65000) transcript = `${transcript.slice(0, 12000)}\n[PARTIE CENTRALE RÉDUITE POUR LA TAILLE]\n${transcript.slice(-52000)}`;
    if (transcript.length < 80) return;
    await loadLocalData().catch(() => {});
    activeTab = "outline";
    const body = showModal();
    setBusy(body, "Je condense les points importants de la discussion…");
    try {
      await loadPrivacySettings(true);
      const safeTranscript = anonymizeText(transcript);
      const result = await callBackend({ transcript: safeTranscript, localOnly: offlineModeChoice, licenseKey }, "MEPROMPT_SUMMARIZE");
      if (typeof result.summary !== "string" || !result.summary.trim()) throw new Error("Le résumé reçu est vide.");
      renderConversationSummary(body, result.summary, result.localFallback ? result.fallbackReason : "");
    } catch (error) {
      showError(body, error.message || "Impossible de résumer cette discussion.");
    }
  }

  function renderConversationSummary(body, summary, fallbackReason = "") {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Brief de reprise en 10 points"));
    body.append(make("p", "ap-panel-description", "Ce brief conserve les éléments essentiels détectés. Relisez-le avant de l’utiliser dans un nouveau fil."));
    if (fallbackReason) body.append(make("div", "ap-local-notice", fallbackReason));
    const field = document.createElement("textarea");
    field.className = "ap-summary-text";
    field.value = summary;
    field.maxLength = 5000;
    field.setAttribute("aria-label", "Brief de reprise résumé");
    body.append(field);
    const status = make("p", "ap-action-status", "Le nouveau fil ne s’ouvrira qu’après votre clic. Le brief n’est pas envoyé automatiquement.");
    body.append(status);
    const actions = make("div", "ap-footer");
    const copy = make("button", "ap-secondary", "Copier le brief");
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(field.value);
        status.textContent = "Brief copié. Vous pouvez le coller dans un nouveau fil.";
      } catch (_error) {
        field.focus();
        field.select();
        status.textContent = "Sélectionnez le texte puis copiez-le avec Ctrl+C.";
      }
    });
    const restart = make("button", "ap-primary", "Ouvrir un nouveau fil et insérer");
    restart.type = "button";
    restart.addEventListener("click", async () => {
      const newThreadButton = findNewThreadButton();
      if (!newThreadButton) {
        status.textContent = "Bouton de nouvelle discussion non détecté. Copiez le brief puis ouvrez un nouveau fil manuellement.";
        return;
      }
      const previousPath = location.pathname;
      const before = readEditorText(findEditor() || document.createElement("textarea"));
      newThreadButton.click();
      status.textContent = "Ouverture du nouveau fil…";
      const deadline = Date.now() + 5000;
      let editor = null;
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        editor = findEditor();
        const currentText = editor ? readEditorText(editor).trim() : "";
        if (editor && (location.pathname !== previousPath || !currentText || currentText !== before)) break;
      }
      editor = findEditor();
      if (!editor) {
        status.textContent = "Le nouveau fil est ouvert, mais sa zone de saisie n’a pas été détectée. Copiez le brief pour le coller manuellement.";
        return;
      }
      const briefPrompt = `Reprends cette conversation à partir du brief ci-dessous. Respecte les décisions et contraintes déjà établies. Si une information manque pour continuer, pose une question courte.\n\n${field.value.trim()}`;
      insertEditorText(editor, briefPrompt);
      activeEditor = editor;
      status.textContent = "Brief inséré dans le nouveau fil. Vérifiez-le puis envoyez-le quand vous êtes prêt.";
    });
    const close = make("button", "ap-secondary", "Fermer");
    close.type = "button";
    close.addEventListener("click", closeModal);
    actions.append(copy, restart, close);
    body.append(actions);
  }

  function findNewThreadButton() {
    const candidates = queryAllOpenRoots("button, a, [role='button']").filter((node) => {
      if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`)) return false;
      const label = `${node.getAttribute("aria-label") || ""} ${node.getAttribute("title") || ""} ${node.getAttribute("data-testid") || ""} ${node.innerText || node.textContent || ""}`.trim();
      const rect = node.getBoundingClientRect();
      return /new[-_ ]chat|new[-_ ]conversation|new[-_ ]thread|start new|nouveau chat|nouvelle discussion|nouvelle conversation|nouveau fil|nouvelle session|new topic|новый чат|создать чат|新建对话|新しいチャット/i.test(label) && rect.width > 0 && rect.height > 0;
    });
    return candidates.sort((a, b) => {
      const aPriority = /new[-_ ]chat|nouveau chat|новый чат|新建对话|新しいチャット/i.test(`${a.getAttribute("aria-label")} ${a.getAttribute("data-testid")} ${a.textContent}`) ? 1 : 0;
      const bPriority = /new[-_ ]chat|nouveau chat|новый чат|新建对话|新しいチャット/i.test(`${b.getAttribute("aria-label")} ${b.getAttribute("data-testid")} ${b.textContent}`) ? 1 : 0;
      return bPriority - aPriority;
    })[0] || null;
  }

  function findOutlineItems() {
    const messages = findConversationMessages();
    const merged = mergeOutlineStore(messages);
    if (merged.length) return merged;

    const pageRoot = document.querySelector("[role='main']") || document.querySelector("main")
      || document.querySelector("#root") || document.querySelector("#app") || document.body;
    if (!(pageRoot instanceof HTMLElement)) return structured;

    const isInPageRoot = (node) => {
      let current = node;
      while (current) {
        if (current === pageRoot) return true;
        const root = current.getRootNode();
        current = current.parentElement || (root instanceof ShadowRoot ? root.host : null);
      }
      return false;
    };
    const isVisibleTextBlock = (node) => {
      if (!(node instanceof HTMLElement) || node.closest(`#${ROOT_ID}`) || !isInPageRoot(node)) return false;
      const text = messageText(node).trim();
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return text.length >= (node.matches("h1,h2,h3,h4,h5,h6") ? 8 : 24)
        && rect.width > 80 && rect.height > 8
        && style.display !== "none" && style.visibility !== "hidden";
    };
    const messageSelector = [
      "article",
      "[role='article']",
      "[data-message-id]",
      "[data-turn-id]",
      "[class*='turn' i]",
      "[class*='message' i]",
      ".ds-markdown",
      ".font-claude-message",
      ".font-claude-response",
      "user-query",
      "model-response",
    ].join(",");
    const candidates = queryAllOpenRoots(messageSelector).filter(isVisibleTextBlock);
    const nodes = candidates.filter((node) => !candidates.some((child) => child !== node && node.contains(child)));

    const seen = new Set();
    const blocks = nodes.map((node) => {
      const text = messageText(node).trim().replace(/\s+/g, " ");
      const normalized = text.toLowerCase();
      if (seen.has(normalized)) return null;
      seen.add(normalized);
      const explicitRole = node.closest("[data-message-author-role], [data-testid*='user-message' i], [data-testid*='assistant' i], .font-user-message, .font-claude-message, .font-claude-response");
      const role = `${explicitRole?.getAttribute("data-message-author-role") || ""} ${explicitRole?.getAttribute("data-testid") || ""} ${explicitRole?.className || ""}`.toLowerCase();
      const speaker = /user|human|query/.test(role) ? "Utilisateur" : /assistant|response|model/.test(role) ? "Assistant" : "Passage";
      return { node, speaker, text };
    }).filter(Boolean);
    if (blocks.length) return blocks;

    const clone = pageRoot.cloneNode(true);
    clone.querySelectorAll("script,style,noscript,nav,header,footer,aside,button,input,textarea,select,[aria-hidden='true'],[data-meprompt-ui],.ap-message-export-toolbar,.ap-native-response-actions")
      .forEach((node) => node.remove());
    const pageText = (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim().slice(0, 70000);
    return pageText.length >= 24 ? [{ node: pageRoot, speaker: "Conversation", text: pageText }] : [];
  }

  function renderChatOutline(body) {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Sommaire du chat"));
    body.append(make("p", "ap-panel-description", "Naviguez entre les messages reconnus (du plus récent au plus ancien) et épinglez ceux à retrouver facilement."));
    const allMessages = findOutlineItems().map((entry, idx) => ({ ...entry, order: idx + 1 }));
    const questionMessages = allMessages.filter((entry) => entry.speaker === "Utilisateur");

    const controlsRow = make("div", "ap-outline-toolbar");
    const refresh = make("button", "ap-secondary", "Actualiser le sommaire");
    refresh.type = "button";
    refresh.addEventListener("click", () => renderChatOutline(body));

    const filterAll = make("button", modalOutlineFilter === "all" ? "ap-secondary ap-bookmark-active" : "ap-secondary", `Tout (${allMessages.length})`);
    filterAll.type = "button";
    filterAll.addEventListener("click", () => {
      modalOutlineFilter = "all";
      renderChatOutline(body);
    });

    const filterQuestions = make("button", modalOutlineFilter === "questions" ? "ap-secondary ap-bookmark-active" : "ap-secondary", `Questions (${questionMessages.length})`);
    filterQuestions.type = "button";
    filterQuestions.addEventListener("click", () => {
      modalOutlineFilter = "questions";
      renderChatOutline(body);
    });

    controlsRow.append(refresh, filterAll, filterQuestions);
    body.append(controlsRow);

    const visibleMessages = (modalOutlineFilter === "questions" ? questionMessages : allMessages).slice().reverse();
    if (!visibleMessages.length) {
      body.append(make("div", "ap-empty-state", modalOutlineFilter === "questions"
        ? "Aucune question utilisateur reconnue sur cette page."
        : "Aucun message de conversation reconnu sur cette page."));
      return;
    }
    const key = conversationKey();
    const pins = new Set(Array.isArray(chatBookmarks[key]) ? chatBookmarks[key] : []);
    const list = make("div", "ap-chat-outline-list");
    visibleMessages.forEach((entry) => {
      const { node, speaker, text, order } = entry;
      const id = entry.stableId || stableMessageId(node, speaker);
      const turnId = entry.turnId || assignTurnId(node);
      const row = make("article", "ap-chat-outline-item");
      const summary = make("div", "ap-chat-outline-copy");
      const messageHeading = make("strong", "", "");
      if (pins.has(id)) messageHeading.append(MePromptIcons.create("pin", 13));
      messageHeading.append(document.createTextNode(`${speaker} #${order}`));
      summary.append(messageHeading);
      summary.append(make("p", "", text.slice(0, 220).replace(/\s+/g, " ")));
      const controls = make("div", "ap-chat-outline-actions");
      const jump = make("button", "ap-secondary", "Aller au message");
      jump.type = "button";
      jump.addEventListener("click", () => {
        closeModal();
        jumpToConversationNode(node, turnId, order - 1, allMessages.length);
      });
      const pin = make("button", pins.has(id) ? "ap-secondary ap-bookmark-active" : "ap-secondary", pins.has(id) ? "Désépingler" : "Épingler");
      pin.type = "button";
      pin.addEventListener("click", async () => {
        const updated = new Set(Array.isArray(chatBookmarks[key]) ? chatBookmarks[key] : []);
        if (updated.has(id)) updated.delete(id);
        else updated.add(id);
        chatBookmarks[key] = [...updated];
        await storageSet({ apChatBookmarks: chatBookmarks });
        lastFloatingOutlineSignature = "";
        renderChatOutline(body);
      });
      controls.append(jump, pin);
      row.append(summary, controls);
      list.append(row);
    });
    body.append(list);
  }

  async function addCurrentResponseToBasket() {
    const message = currentAssistantNode?.isConnected ? currentAssistantNode : findLastAssistantMessage();
    if (!message) throw new Error("MePrompt n’a pas trouvé la réponse à ajouter. Actualise la page puis réessaie.");
    currentAssistantNode = message;
    const selection = window.getSelection();
    let excerpt = "";
    if (selection?.rangeCount && selection.toString().trim()) {
      const container = selection.getRangeAt(0).commonAncestorContainer;
      const element = container.nodeType === Node.ELEMENT_NODE ? container : container.parentElement;
      if (element && message.contains(element)) excerpt = selection.toString().trim();
    }
    const text = (excerpt || messageText(message).trim()).slice(0, 12000);
    if (!text) throw new Error("La réponse détectée ne contient pas de texte à enregistrer.");
    await loadPrivacySettings(true);
    const item = {
      id: crypto.randomUUID(),
      title: text.split(/\r?\n/).find((line) => line.trim())?.trim().slice(0, 90) || "Extrait de réponse",
      text,
      source: location.hostname,
      url: location.href,
      addedAt: Date.now(),
    };
    answerBasket = [item, ...answerBasket].slice(0, 10);
    await storageSet({ apAnswerBasket: answerBasket });
    updateBasketBadge();
    flashExportStatus(basketTrigger, "Ajouté au panier");
    if (activeTab === "basket" && modalBody) renderAnswerBasket(modalBody);
  }

  function renderAnswerBasket(body) {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Panier à réponses"));
    body.append(make("p", "ap-panel-description", "Rassemblez les réponses ou extraits utiles de plusieurs discussions, puis demandez une synthèse finale."));
    if (!answerBasket.length) {
      body.append(make("div", "ap-empty-state", "Le panier est vide. Sous une réponse, cliquez sur « + Ajouter au panier ». Vous pouvez sélectionner un passage pour n’ajouter que cet extrait."));
      return;
    }
    const list = make("div", "ap-basket-list");
    answerBasket.forEach((item, index) => {
      const card = make("article", "ap-basket-item");
      card.append(make("strong", "", `${index + 1}. ${item.title || "Extrait de réponse"}`));
      card.append(make("p", "", (item.text || "").slice(0, 260)));
      card.append(make("small", "", `${item.source || "IA"} · ${new Date(item.addedAt || Date.now()).toLocaleString()}`));
      const remove = make("button", "ap-secondary", "Retirer");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        answerBasket = answerBasket.filter((entry) => entry.id !== item.id);
        await storageSet({ apAnswerBasket: answerBasket });
        updateBasketBadge();
        renderAnswerBasket(body);
        syncTrigger();
      });
      card.append(remove);
      list.append(card);
    });
    body.append(list);
    const status = make("p", "ap-action-status", "" );
    status.setAttribute("aria-live", "polite");
    body.append(status);
    const synthesize = make("button", "ap-primary ap-basket-synthesize", "Synthétiser tout le panier");
    synthesize.type = "button";
    synthesize.addEventListener("click", () => {
      let remaining = 10000;
      const material = answerBasket.map((item, index) => {
        if (remaining <= 0) return "";
        const header = `SOURCE ${index + 1} — ${item.source || "IA inconnue"} — ${item.url || "URL inconnue"}\n`;
        const excerpt = (item.text || "").slice(0, Math.max(0, remaining - header.length - 2));
        remaining -= header.length + excerpt.length + 2;
        return `${header}${excerpt}`;
      }).filter(Boolean).join("\n\n");
      const prompt = `À partir des sources du panier ci-dessous, produis une synthèse intégrée. Regroupe les informations qui se complètent, signale clairement les contradictions et les points incertains, conserve les décisions et chiffres avec leur source, et termine par les prochaines actions concrètes. Ne répète pas chaque source séparément.\n\n${material}`;
      draftForModal = prompt;
      lastDraft = prompt;
      activeMode = "turbo";
      densityChoice = "actionable";
      selectedSkillId = "auto";
      detectedSkillId = "auto";
      activeTab = "optimize";
      currentWebResults = [];
      root.querySelectorAll(".ap-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab.dataset.tab === "optimize")));
      clarificationAnswers = [];
      optimizationId = crypto.randomUUID();
      requestAndRender(body, {
        draft: prompt,
        answers: [],
        language: "same",
        mode: "turbo",
        skillId: "auto",
        licenseKey,
        userProfile: getSelectedProfile(),
        forceEnglish: false,
        uiLanguage: navigator.language.toLowerCase().startsWith("en") ? "en" : "fr",
        targetAI: location.hostname,
        pageContext: null,
        webContext: [],
        density: densityChoice,
        optimizationId,
      });
    });
    body.append(synthesize);
  }

  async function beginOptimization() {
    if (requestInProgress) return;
    const editor = findEditor();
    activeEditor = editor;
    const draft = editor ? readEditorText(editor).trim() : "";
    draftForModal = draft;
    lastDraft = draft;
    clarificationAnswers = [];
    variableValues = {};
    activeChainSteps = null;
    activeChainStepIndex = 0;
    chainState = null;
    optimizationId = crypto.randomUUID();
    activeTab = "optimize";
    selectedSkillId = "auto";
    detectedSkillId = "auto";
    activeMode = "guided";
    languageChoice = looksLikeCreativePrompt(draft) ? "en" : "same";
    includePageContext = true;
    includeWebSearch = false;
    devilsAdvocateChoice = false;
    applyStyleChoice = true;
    currentWebResults = [];
    const body = showModal();
    try {
      await loadLocalData();
      updateSkillPills();
      renderOptimizer(body);
    } catch (_error) {
      showError(body, "Impossible de lire les données locales de MePrompt.");
    }
  }

  function getSelectedProfile() {
    return profiles.find((profile) => profile.id === activeProfileId) || null;
  }

  function renderOptimizer(body) {
    body.replaceChildren();
    if (!draftForModal) {
      body.append(make("p", "ap-intro", "Aucune zone de saisie n’a été détectée. Saisissez votre demande ici pour continuer."));
      const input = document.createElement("textarea");
      input.className = "ap-free-text";
      input.rows = 6;
      input.maxLength = 12000;
      input.placeholder = "Décrivez ce que vous voulez obtenir…";
      input.setAttribute("aria-label", "Votre demande");
      body.append(input);
      const continueButton = make("button", "ap-primary", "Continuer");
      continueButton.type = "button";
      continueButton.addEventListener("click", () => {
        const value = input.value.trim();
        if (value.length < 3) {
          input.focus();
          return;
        }
        draftForModal = value;
        lastDraft = value;
        renderOptimizer(body);
      });
      body.append(continueButton);
      return;
    }

    body.append(make("p", "ap-intro", "Choisissez comment MePrompt doit travailler sur votre brouillon."));
    body.append(createAuditCard(auditPromptLocal(draftForModal)));
    const modes = make("div", "ap-mode-picker");
    [
      ["guided", "Mode guidé", "Questions utiles, explications et options simples.", "list"],
      ["turbo", "Mode Turbo", "Réécriture structurée immédiate, sans questions.", "zap"],
    ].forEach(([id, title, description, iconName]) => {
      const button = make("button", "ap-mode-card", "");
      button.type = "button";
      button.setAttribute("aria-pressed", String(activeMode === id));
      const heading = make("strong", "", "");
      heading.append(MePromptIcons.create(iconName, 15), document.createTextNode(title));
      button.append(heading, make("span", "", description));
      button.addEventListener("click", () => {
        activeMode = id;
        modes.querySelectorAll(".ap-mode-card").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      });
      modes.append(button);
    });
    body.append(modes);

    const profileRow = make("label", "ap-profile-select-row");
    profileRow.append(make("span", "", "Profil métier"));
    const profileSelect = document.createElement("select");
    profileSelect.className = "ap-profile-select";
    const noProfile = document.createElement("option");
    noProfile.value = "";
    noProfile.textContent = "Aucun profil";
    profileSelect.append(noProfile);
    (accountPlan === "pro" ? profiles : profiles.slice(0, 1)).forEach((profile) => {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = profile.name;
      profileSelect.append(option);
    });
    profileSelect.value = activeProfileId;
    profileSelect.addEventListener("change", async () => {
      activeProfileId = profileSelect.value;
      await storageSet({ apActiveProfileId: activeProfileId });
    });
    profileRow.append(profileSelect);
    body.append(profileRow);

    if (capturedPageContext && accountPlan === "pro") {
      const contextRow = make("label", "ap-context-toggle");
      const contextCheckbox = document.createElement("input");
      contextCheckbox.type = "checkbox";
      contextCheckbox.className = "ap-context-checkbox";
      contextCheckbox.checked = includePageContext;
      contextCheckbox.addEventListener("change", () => { includePageContext = contextCheckbox.checked; });
      contextRow.append(contextCheckbox);
      const contextInfo = make("span", "", `Inclure la page capturée : ${capturedPageContext.title || capturedPageContext.url}`);
      contextRow.append(contextInfo);
      body.append(contextRow);
    }

    const languageRow = make("label", "ap-language");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "ap-language-checkbox";
    checkbox.checked = languageChoice === "en" || selectedSkillId === "graphiste" || selectedSkillId === "cineaste";
    checkbox.addEventListener("change", () => { languageChoice = checkbox.checked ? "en" : "same"; });
    languageRow.append(checkbox, make("span", "", "Générer le prompt final en anglais (recommandé pour l’image et la vidéo)"));
    body.append(languageRow);

    const densityRow = make("label", "ap-density-row");
    densityRow.append(make("span", "", "Densité de réponse"));
    const densitySelect = document.createElement("select");
    densitySelect.className = "ap-density-select";
    [["concise", "Ultra-concis"], ["actionable", "Actionnable"], ["detailed", "Détaillé"]].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = accountPlan === "pro" || value === "actionable" ? label : `${label} · Pro`;
      option.disabled = accountPlan !== "pro" && value !== "actionable";
      densitySelect.append(option);
    });
    if (accountPlan !== "pro") densityChoice = "actionable";
    densitySelect.value = densityChoice;
    densitySelect.addEventListener("change", async () => {
      densityChoice = densitySelect.value;
      await storageSet({ apResponseDensity: densityChoice });
    });
    densityRow.append(densitySelect);
    body.append(densityRow);

    const offlineRow = make("label", "ap-feature-toggle ap-offline-toggle");
    const offlineCheckbox = document.createElement("input");
    offlineCheckbox.type = "checkbox";
    offlineCheckbox.checked = offlineModeChoice;
    offlineCheckbox.addEventListener("change", async () => {
      offlineModeChoice = offlineCheckbox.checked;
      await storageSet({ apOfflineMode: offlineModeChoice });
    });
    const offlineCopy = make("span", "ap-feature-toggle-copy");
    const offlineHeading = make("strong", "", "");
    offlineHeading.append(MePromptIcons.create("zap", 14), document.createTextNode("Mode Hors-ligne / Éco"));
    offlineCopy.append(offlineHeading, make("small", "", "Construire un prompt local sans appel au backend ni fournisseur IA."));
    offlineRow.append(offlineCheckbox, offlineCopy);
    body.append(offlineRow);

    const advancedOptions = make("div", "ap-prompt-guardrails");
    const featureToggles = {};
    const optionSpecs = [
      ["antiHallucination", "shield", "Mode Anti-Hallucination", "Signaler les faits incertains et ne pas inventer de sources ou de chiffres."],
      ["devilsAdvocate", "search", "Mode Avocat du Diable", "Chercher les failles, risques et contre-arguments utiles."],
      ["generateVariants", "list", "Générer 3 variantes stratégiques", "Comparer les options prudente, audacieuse et minimaliste."],
    ];
    optionSpecs.forEach(([key, iconName, titleText, detail]) => {
      const row = make("label", "ap-feature-toggle");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = key === "antiHallucination" ? antiHallucinationChoice : key === "devilsAdvocate" ? devilsAdvocateChoice : generateVariantsChoice;
      if (accountPlan !== "pro" && key !== "antiHallucination") {
        input.checked = false;
        input.disabled = true;
        row.title = "Option réservée à MePrompt Pro.";
      }
      input.addEventListener("change", async () => {
        if (key === "antiHallucination") antiHallucinationChoice = input.checked;
        if (key === "devilsAdvocate") devilsAdvocateChoice = input.checked;
        if (key === "generateVariants") generateVariantsChoice = input.checked;
        if (key === "antiHallucination") await storageSet({ apAntiHallucination: input.checked });
        if (key === "generateVariants") await storageSet({ apGenerateVariants: input.checked });
      });
      const copy = make("span", "ap-feature-toggle-copy");
      const optionTitle = make("strong", "", "");
      optionTitle.append(MePromptIcons.create(iconName, 14), document.createTextNode(titleText));
      copy.append(optionTitle, make("small", "", detail));
      row.append(input, copy);
      advancedOptions.append(row);
      featureToggles[key] = input;
    });
    if (styleRules && accountPlan === "pro") {
      const styleRow = make("label", "ap-feature-toggle");
      const styleInput = document.createElement("input");
      styleInput.type = "checkbox";
      styleInput.checked = applyStyleChoice;
      styleInput.addEventListener("change", () => { applyStyleChoice = styleInput.checked; });
      const styleCopy = make("span", "ap-feature-toggle-copy");
      const styleTitle = make("strong", "", "");
      styleTitle.append(MePromptIcons.create("user", 14), document.createTextNode("Appliquer mon empreinte de style"));
      styleCopy.append(styleTitle, make("small", "", "Consignes extraites localement dans les réglages."));
      styleRow.append(styleInput, styleCopy);
      advancedOptions.append(styleRow);
      featureToggles.applyStyle = styleInput;
    }
    body.append(advancedOptions);

    const webRow = make("label", "ap-web-search-toggle");
    const webCheckbox = document.createElement("input");
    webCheckbox.type = "checkbox";
    webCheckbox.checked = includeWebSearch;
    webCheckbox.addEventListener("change", () => { includeWebSearch = webCheckbox.checked; });
    const webLabel = make("span", "", "");
    webLabel.append(MePromptIcons.create("search", 14), document.createTextNode("Enrichir avec une recherche web avant d’envoyer (ouvre un onglet de sources à vérifier)"));
    webRow.append(webCheckbox, webLabel);
    if (accountPlan === "pro") body.append(webRow);

    const footer = make("div", "ap-footer");
    footer.append(make("span", "ap-footnote", "Le prompt sera affiché avant insertion."));
    const submit = make("button", "ap-primary", "Optimiser le brouillon");
    submit.type = "button";
    submit.addEventListener("click", () => {
      if (submit.disabled) return;
      submit.disabled = true;
      const payload = {
        draft: draftForModal,
        answers: [],
        language: languageChoice,
        mode: activeMode,
        prompt: draftForModal,
        skillId: selectedSkillId,
        licenseKey,
        plan: accountPlan,
        userProfile: getSelectedProfile(),
        forceEnglish: checkbox.checked,
        uiLanguage: navigator.language.toLowerCase().startsWith("en") ? "en" : "fr",
        targetAI: location.hostname,
        pageContext: accountPlan === "pro" && capturedPageContext && includePageContext ? capturedPageContext : null,
        webContext: [],
        density: densityChoice,
        localOnly: offlineCheckbox.checked,
        antiHallucination: featureToggles.antiHallucination.checked,
        devilsAdvocate: featureToggles.devilsAdvocate.checked,
        generateVariants: featureToggles.generateVariants.checked,
        styleRules: featureToggles.applyStyle?.checked ? styleRules : "",
        optimizationId,
      };
      if (!webCheckbox.checked) {
        requestAndRender(body, payload);
        return;
      }
      requestInProgress = true;
      setBusy(body, "Recherche de trois sources web récentes…");
      captureWebResults(draftForModal).then((results) => {
        currentWebResults = results;
        payload.webContext = results;
        requestAndRender(body, payload);
      }).catch((error) => {
        requestInProgress = false;
        showError(body, `${error.message} L’onglet de recherche, s’il a été ouvert, reste disponible pour consultation.`, () => renderOptimizer(body));
        updateSkillPills();
      });
    });
    footer.append(submit);
    body.append(footer);
  }

  function auditPromptLocal(text) {
    const value = String(text || "").toLocaleLowerCase("fr");
    const dimensions = [
      ["objectif clair", 20, /\b(écris|rédige|crée|conçois|analyse|explique|compare|développe|génère|write|create|build|analyze|explain|compare|design|generate|produce|review)\b/],
      ["contexte et raison d'usage", 20, /\b(contexte|dans le cadre|pour mon|afin de|parce que|utilisé pour|background|context|because|in order to|for my|used for)\b/],
      ["public cible", 15, /\b(public cible|destiné à|destinée à|client|lecteur|utilisateur|audience|target audience|customer|reader|user|for whom)\b/],
      ["contraintes", 15, /\b(contrainte|limite|évite|sans|ton|style|budget|délai|longueur|constraint|limit|avoid|without|tone|style|budget|deadline|length)\b/],
      ["format de sortie", 15, /\b(format|tableau|liste|étapes|email|courriel|rapport|json|plan|script|table|bullet points|steps|report|output|deliverable)\b/],
      ["détails concrets ou exemples", 15, /\b(exemple|par exemple|notamment|comme|chiffré|en \d+|example|for example|such as|including|\d+\s*(%|pages|mots|words|days))\b/],
    ];
    const missing = dimensions.filter(([, , pattern]) => !pattern.test(value)).map(([label]) => label);
    const score = dimensions.filter(([, , pattern]) => pattern.test(value)).reduce((total, [, weight]) => total + weight, 0);
    return { score, missing };
  }

  function createAuditCard(audit, finalAudit) {
    const card = make("section", "ap-audit-card");
    const header = make("div", "ap-audit-header");
    header.append(make("strong", "", `Score de puissance : ${audit.score}/100`));
    if (finalAudit) header.append(make("span", "ap-audit-final-score", `Après MePrompt : ${finalAudit.score}/100`));
    card.append(header);
    const meter = make("div", "ap-audit-meter");
    const fill = make("span", "ap-audit-fill");
    fill.style.width = `${Math.max(0, Math.min(100, audit.score))}%`;
    meter.append(fill);
    card.append(meter);
    if (accountPlan === "pro" && audit.missing?.length) {
      card.append(make("p", "ap-audit-missing", `À préciser : ${audit.missing.join(" · ")}`));
    } else if (accountPlan !== "pro") {
      card.append(make("p", "ap-audit-missing", "Diagnostic détaillé disponible avec MePrompt Pro."));
    } else {
      card.append(make("p", "ap-audit-missing", "Les principaux éléments sont présents."));
    }
    if (finalAudit) {
      const finalMeter = make("div", "ap-audit-meter ap-audit-meter-final");
      const finalFill = make("span", "ap-audit-fill");
      finalFill.style.width = `${Math.max(0, Math.min(100, finalAudit.score))}%`;
      finalMeter.append(finalFill);
      card.append(finalMeter);
    }
    card.append(make("p", "ap-audit-disclaimer", "Estimation structurelle basée sur les détails présents dans le texte."));
    return card;
  }

  async function requestAndRender(body, payload) {
    requestInProgress = true;
    updateSkillPills();
    setBusy(body);
    try {
      const protectedPayload = await protectPayload(payload);
      const result = await callBackend(protectedPayload);
      if (result?.plan) {
        accountPlan = result.plan === "pro" ? "pro" : "free";
        if (accountPlan === "free") licenseKey = "";
        await storageSet({ apPlan: accountPlan, apLicenseKey: licenseKey });
        updateSkillPills();
      }
      if (result?.questionLanguage) questionLanguage = result.questionLanguage;
      if (result?.detectedSkill) {
        detectedSkillId = result.detectedSkill;
        updateSkillPills();
      }
      if (result?.status === "complete" && typeof result.prompt_final === "string" && result.prompt_final.trim()) {
        currentPreview = result.prompt_final.trim();
        await recordPromptHistory(currentPreview, result.detectedSkill || selectedSkillId).catch(() => {});
        renderPreview(body, currentPreview, result.quota, result.detectedSkill, result.finalAudit, result.audit, result.chain_steps, 0, currentWebResults, Boolean(result.localFallback), result.fallbackReason || "");
        requestInProgress = false;
        updateSkillPills();
        syncTrigger();
        return;
      }

      if (result?.status === "clarify" && Array.isArray(result.questions) && result.questions.length >= 1 && result.questions.length <= (accountPlan === "pro" ? 4 : 2)) {
        renderQuestions(body, result, protectedPayload);
        requestInProgress = false;
        updateSkillPills();
        return;
      }
      throw new Error("Le serveur a renvoyé un résultat incomplet. Réessayez.");
    } catch (error) {
      showError(body, error.message || "Une erreur inattendue est survenue.", () => requestAndRender(body, payload));
      requestInProgress = false;
      updateSkillPills();
    }
  }

  function appendSkillBanner(body, skillId) {
    const skill = SKILL_META[skillId];
    if (!skill || skillId === "auto") return;
    const banner = make("div", "ap-skill-banner");
    const skillHeading = make("strong", "", "");
    skillHeading.append(MePromptIcons.create(SKILL_LUCIDE[skillId] || "sparkles", 15), document.createTextNode(`Mode ${skill.name} activé`));
    banner.append(skillHeading);
    banner.append(make("p", "", questionLanguage === "anglais" ? skill.introEn : skill.intro));
    body.append(banner);
  }

  function renderPreview(body, text, quota, skillId = "auto", finalAudit = null, draftAudit = null, chainSteps = null, chainStepIndex = 0, webResults = currentWebResults, localFallback = false, fallbackReason = "") {
    body.replaceChildren();
    appendSkillBanner(body, skillId);
    body.append(make("div", "ap-preview-heading", "Votre prompt est prêt. Vous pouvez le modifier avant de l’insérer."));
    body.append(createAuditCard(draftAudit || auditPromptLocal(lastDraft), finalAudit || auditPromptLocal(text)));
    if (localFallback) body.append(make("div", "ap-local-notice", `Prompt construit localement. ${fallbackReason || "Le backend n’était pas disponible."} Le prompt a été sauvegardé dans le coffre-fort.`));
    activeChainSteps = Array.isArray(chainSteps) ? chainSteps : null;
    activeChainStepIndex = chainStepIndex;
    if (activeChainSteps) {
      const step = activeChainSteps[activeChainStepIndex];
      body.append(make("div", "ap-chain-plan", `Étape ${step.id}/3 — ${step.title} : ${step.goal}`));
    }
    if (quota && Number.isFinite(quota.remaining)) {
      body.append(make("p", "ap-quota-note", `${quota.remaining} optimisation${quota.remaining === 1 ? "" : "s"} restante${quota.remaining === 1 ? "" : "s"} aujourd’hui sur ${quota.limit}.`));
    }
    if (Array.isArray(webResults) && webResults.length) {
      const sourceBox = make("section", "ap-web-sources");
      sourceBox.append(make("strong", "", "Sources web ajoutées au contexte — à vérifier"));
      const sourceList = make("ul", "");
      webResults.forEach((source) => {
        const item = make("li", "");
        const link = make("a", "", source.title || source.url);
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.append(link);
        sourceList.append(item);
      });
      sourceBox.append(sourceList);
      body.append(sourceBox);
    }
    const preview = document.createElement("textarea");
    preview.className = "ap-preview-text";
    preview.maxLength = 30000;
    preview.value = text;
    preview.setAttribute("aria-label", "Aperçu modifiable du prompt final");
    body.append(preview);
    const variableFields = make("div", "ap-variable-fields");
    body.append(variableFields);
    renderPromptVariables(variableFields, preview);
    preview.addEventListener("input", () => renderPromptVariables(variableFields, preview));

    const status = make("p", "ap-action-status", "");
    status.setAttribute("aria-live", "polite");
    body.append(status);
    const transferRow = make("div", "ap-transfer-row");
    transferRow.append(make("span", "ap-transfer-label", "Transférer le prompt vers :"));
    [["chatgpt", "ChatGPT"], ["claude", "Claude"], ["gemini", "Gemini"]].forEach(([target, label]) => {
      const transfer = make("button", "ap-secondary ap-transfer-button", "");
      transfer.append(MePromptIcons.create("arrow", 13), document.createTextNode(label));
      transfer.type = "button";
      transfer.addEventListener("click", async () => {
        const resolved = resolvePromptTemplate(preview.value);
        if (resolved.missing.length) {
          status.textContent = `Complétez d’abord les champs : ${resolved.missing.join(", ")}.`;
          variableFields.querySelector("input")?.focus();
          return;
        }
        transfer.disabled = true;
        status.textContent = `Ouverture de ${label} et insertion du prompt…`;
        try {
          await loadPrivacySettings(true);
          await transferPromptToAI(target, resolved.text);
          status.textContent = `Prompt inséré dans ${label}. Vérifiez-le puis envoyez-le depuis le nouvel onglet.`;
        } catch (error) {
          status.textContent = error.message || `Impossible de transférer le prompt vers ${label}.`;
        } finally {
          transfer.disabled = false;
        }
      });
      transferRow.append(transfer);
    });
    body.append(transferRow);
    const actions = make("div", "ap-preview-actions");
    const insert = make("button", "ap-primary", "");
    insert.append(MePromptIcons.create("copy", 14), document.createTextNode("Insérer dans le champ"));
    insert.type = "button";
    insert.addEventListener("click", () => {
      const editor = activeEditor?.isConnected ? activeEditor : findEditor();
      if (!editor) {
        status.textContent = "La zone de saisie n’est plus disponible. Rouvrez MePrompt depuis la page.";
        return;
      }
      const resolved = resolvePromptTemplate(preview.value);
      if (resolved.missing.length) {
        status.textContent = `Remplissez ces champs avant l’insertion : ${resolved.missing.join(", ")}.`;
        variableFields.querySelector("input")?.focus();
        return;
      }
      insertEditorText(editor, resolved.text);
      status.textContent = "Prompt inséré. Vous pouvez encore le relire avant de l’envoyer.";
    });
    const insertSend = make("button", "ap-primary", "");
    insertSend.append(MePromptIcons.create("send", 14), document.createTextNode("Insérer & Envoyer"));
    insertSend.type = "button";
    insertSend.addEventListener("click", async () => {
      const editor = activeEditor?.isConnected ? activeEditor : findEditor();
      if (!editor) {
        status.textContent = "La zone de saisie n’est plus disponible. Rouvrez MePrompt depuis la page.";
        return;
      }
      const resolved = resolvePromptTemplate(preview.value);
      if (resolved.missing.length) {
        status.textContent = `Remplissez ces champs avant l’insertion : ${resolved.missing.join(", ")}.`;
        variableFields.querySelector("input")?.focus();
        return;
      }
      insertEditorText(editor, resolved.text);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const send = findSendButton(editor);
      if (!send) {
        status.textContent = "Prompt inséré, mais le bouton d’envoi de ce site n’a pas été détecté.";
        return;
      }
      send.click();
      status.textContent = "Prompt inséré et envoyé.";
      advanceChainAfterSend();
    });
    const favorite = make("button", "ap-secondary", "Ajouter à Mes Prompts");
    favorite.type = "button";
    favorite.addEventListener("click", async () => {
      const prompt = preview.value.trim();
      if (!prompt) return;
      const existing = favorites.find((item) => item.prompt === prompt);
      if (!existing && accountPlan !== "pro" && new Set([...favorites, ...promptHistory].map((item) => item.prompt)).size >= 10) {
        status.textContent = "Le coffre Gratuit conserve 10 prompts. Passez à Pro pour une bibliothèque étendue.";
        return;
      }
      if (!existing) {
        favorites = [{
          id: crypto.randomUUID(),
          name: prompt.split(/\r?\n/).find((line) => line.trim())?.slice(0, 60) || "Prompt enregistré",
          prompt,
          skillId: SKILL_META[selectedSkillId === "auto" ? detectedSkillId : selectedSkillId] ? (selectedSkillId === "auto" ? detectedSkillId : selectedSkillId) : "auto",
          createdAt: new Date().toISOString(),
          site: location.hostname,
        }, ...favorites];
        if (accountPlan !== "pro") favorites = favorites.slice(0, 10);
        await storageSet({ apPromptFavorites: favorites });
      }
      status.textContent = existing ? "Ce prompt est déjà dans Mes Prompts." : "Prompt enregistré dans Mes Prompts.";
    });
    const done = make("button", "ap-secondary", "Terminer");
    done.type = "button";
    done.addEventListener("click", closeModal);
    actions.append(insert, insertSend, favorite, done);
    body.append(actions);
  }

  function promptVariableNames(text) {
    return [...new Set([...text.matchAll(/\{\{([A-Z][A-Z0-9_]{1,48})\}\}/g)].map((match) => match[1]))].slice(0, 8);
  }

  function variableLabel(name) {
    return name.toLocaleLowerCase("fr").split("_").filter(Boolean).join(" ").replace(/^./, (letter) => letter.toLocaleUpperCase("fr"));
  }

  function renderPromptVariables(container, preview) {
    const names = promptVariableNames(preview.value);
    container.replaceChildren();
    container.hidden = names.length === 0;
    if (!names.length) return;
    container.append(make("div", "ap-variable-heading", "Complétez les informations à personnaliser"));
    names.forEach((name) => {
      const label = make("label", "ap-variable-field");
      label.append(make("span", "", variableLabel(name)));
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 1000;
      input.className = "ap-variable-input";
      input.placeholder = `Valeur pour ${variableLabel(name).toLocaleLowerCase("fr")}`;
      input.value = variableValues[name] || "";
      input.addEventListener("input", () => { variableValues[name] = input.value; });
      label.append(input);
      container.append(label);
    });
  }

  function resolvePromptTemplate(template) {
    const names = promptVariableNames(template);
    const missing = names.filter((name) => !variableValues[name]?.trim());
    if (missing.length) return { text: template, missing: missing.map(variableLabel) };
    let text = template;
    names.forEach((name) => { text = text.replaceAll(`{{${name}}}`, variableValues[name].trim()); });
    return { text, missing: [] };
  }

  function findSendButton(editor) {
    const form = editor.closest("form");
    const buttons = form ? [...form.querySelectorAll("button")]
      : queryAllOpenRoots("button").filter((button) => !button.closest(`#${ROOT_ID}`));
    return buttons.find((button) => !button.disabled && /send|submit|generate|envoyer|générer|создать/i.test(
      `${button.getAttribute("aria-label") || ""} ${button.title || ""} ${button.innerText || ""} ${button.getAttribute("data-testid") || ""}`,
    )) || buttons.find((button) => !button.disabled && button.type === "submit") || null;
  }

  function advanceChainAfterSend() {
    if (!activeChainSteps) return;
    const nextIndex = activeChainStepIndex + 1;
    if (nextIndex >= activeChainSteps.length) {
      chainState = null;
      activeChainSteps = null;
      syncResponseTools();
      return;
    }
    const lastMessage = findLastAssistantMessage();
    chainState = {
      steps: activeChainSteps,
      nextIndex,
      skillId: detectedSkillId,
      waitingForResponse: true,
      lastResponseFingerprint: assistantFingerprint(lastMessage),
    };
    syncResponseTools();
  }

  function openNextChainStep() {
    if (!chainState || chainState.waitingForResponse) return;
    const state = chainState;
    const assistant = findLastAssistantMessage();
    const responseText = (assistant?.innerText || assistant?.textContent || "").trim().slice(-16000);
    if (!responseText) return;
    const stepIndex = state.nextIndex;
    const step = state.steps[stepIndex];
    let prompt = step.prompt;
    const responseTokenPattern = /\{\{REPONSE_ETAPE(?:_PRECEDENTE|_[12])\}\}/;
    if (responseTokenPattern.test(prompt)) {
      prompt = prompt.replace(/\{\{REPONSE_ETAPE(?:_PRECEDENTE|_[12])\}\}/g, responseText);
    } else {
      const contextHeading = /(\[(?:OBJECTIF & CONTEXTE|OBJECTIVE & CONTEXT)\])/i;
      prompt = prompt.replace(contextHeading, `$1\nRésultat utile de l’étape précédente :\n${responseText}`);
    }

    chainState = null;
    activeChainSteps = state.steps;
    activeChainStepIndex = stepIndex;
    selectedSkillId = state.skillId || detectedSkillId || "auto";
    detectedSkillId = selectedSkillId;
    lastDraft = prompt;
    draftForModal = prompt;
    variableValues = {};
    activeTab = "optimize";
    const body = showModal();
    renderPreview(body, prompt, null, selectedSkillId, null, auditPromptLocal(prompt), activeChainSteps, activeChainStepIndex);
    updateSkillPills();
  }

  function openRefineOptions(messageOverride = null) {
    const message = messageOverride?.isConnected ? messageOverride : findLastAssistantMessage();
    const response = message ? messageText(message).trim() : "";
    if (!response) return;
    activeTab = "optimize";
    const body = showModal();
    renderRefineOptions(body, response);
  }

  function renderRefineOptions(body, response) {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Ajuster la réponse"));
    body.append(make("p", "ap-panel-description", "Choisissez une amélioration. MePrompt l’ajoutera à la conversation pour que l’IA reprenne sa réponse."));
    const choices = [
      "Rendre la réponse plus concrète avec des exemples applicables.",
      "Raccourcir la réponse d’environ 50 % sans perdre les idées clés ni les informations importantes.",
      "Passer en mode critique : relever les failles, les hypothèses fragiles et proposer une version corrigée.",
    ];
    const select = make("div", "ap-refine-choices");
    let chosen = choices[0];
    choices.forEach((choice) => {
      const button = make("button", "ap-refine-choice", choice);
      button.type = "button";
      button.setAttribute("aria-pressed", String(choice === chosen));
      button.addEventListener("click", () => {
        chosen = choice;
        select.querySelectorAll(".ap-refine-choice").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      });
      select.append(button);
    });
    body.append(select);
    const custom = document.createElement("textarea");
    custom.className = "ap-free-text ap-refine-custom";
    custom.maxLength = 1000;
    custom.placeholder = "Ou décrivez votre propre ajustement…";
    body.append(custom);
    body.append(make("p", "ap-action-status", `Réponse ciblée : ${response.slice(0, 260)}${response.length > 260 ? "…" : ""}`));
    const footer = make("div", "ap-footer");
    footer.append(make("span", "ap-footnote", "L’IA verra déjà sa réponse dans cette conversation."));
    const send = make("button", "ap-primary", "Insérer & Envoyer");
    send.type = "button";
    send.addEventListener("click", async () => {
      const editor = activeEditor?.isConnected ? activeEditor : findEditor();
      if (!editor) {
        showError(body, "Aucune zone de saisie n’a été détectée sur cette page.");
        return;
      }
      const request = `Reprends ta réponse précédente et applique cet ajustement : ${custom.value.trim() || chosen}\n\nConserve les faits déjà établis, corrige les éléments nécessaires et fournis directement la version révisée.`;
      insertEditorText(editor, request);
      await new Promise((resolve) => setTimeout(resolve, 80));
      const sendButton = findSendButton(editor);
      if (!sendButton) {
        showError(body, "L’instruction a été insérée, mais le bouton d’envoi n’a pas été détecté.");
        return;
      }
      sendButton.click();
      closeModal();
    });
    footer.append(send);
    body.append(footer);
  }

  function renderFavorites(body) {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Coffre-fort de prompts"));
    body.append(make("p", "ap-panel-description", "Les prompts générés sont enregistrés automatiquement sur cet appareil. Les favoris et l’historique peuvent être exportés ou importés en JSON."));
    const tools = make("div", "ap-library-tools");
    const exportButton = make("button", "ap-secondary", "Exporter .json");
    exportButton.type = "button";
    exportButton.addEventListener("click", exportPromptLibrary);
    const importButton = make("button", "ap-secondary", "Importer .json");
    importButton.type = "button";
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "application/json,.json";
    fileInput.hidden = true;
    importButton.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        if (file.size > 4000000) throw new Error("Le fichier dépasse 4 Mo.");
        const data = JSON.parse(await file.text());
        const imported = Array.isArray(data) ? data : data?.prompts;
        if (!Array.isArray(imported)) throw new Error("Format de coffre-fort non reconnu.");
        const valid = imported.slice(0, 200).filter((item) => item && typeof item.prompt === "string" && item.prompt.trim() && item.prompt.length <= 30000).map((item) => ({
          id: typeof item.id === "string" ? item.id.slice(0, 100) : crypto.randomUUID(),
          name: typeof item.name === "string" ? item.name.slice(0, 100) : "Prompt importé",
          prompt: item.prompt.trim(),
          skillId: SKILL_META[item.skillId] ? item.skillId : "auto",
          createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
          site: typeof item.site === "string" ? item.site.slice(0, 200) : "importé",
        }));
        if (!valid.length) throw new Error("Aucun prompt valide trouvé dans ce fichier.");
        const seen = new Set([...favorites, ...promptHistory].map((item) => item.prompt));
        const merged = [...favorites];
        valid.forEach((item) => { if (!seen.has(item.prompt)) { seen.add(item.prompt); merged.unshift(item); } });
        favorites = accountPlan === "pro" ? merged : merged.slice(0, 10);
        await storageSet({ apPromptFavorites: favorites });
        await loadLocalData();
        renderFavorites(body);
        body.prepend(make("div", "ap-library-status", `${valid.length} prompt(s) importé(s) ou déjà présent(s).`));
      } catch (error) {
        body.prepend(make("div", "ap-error", error.message || "Import impossible."));
      } finally {
        fileInput.value = "";
      }
    });
    tools.append(exportButton, importButton, fileInput);
    tools.hidden = accountPlan !== "pro";
    body.append(tools);
    const category = document.createElement("select");
    category.className = "ap-profile-select ap-library-filter";
    [["all", "Tous les domaines"], ...Object.entries(SKILL_META).filter(([id]) => id !== "auto").map(([id, skill]) => [id, skill.name]), ["auto", "Universel"]].forEach(([id, label]) => {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = label;
      category.append(option);
    });
    category.value = librarySkillFilter;
    category.addEventListener("change", () => { librarySkillFilter = category.value; libraryDisplayLimit = 200; renderFavorites(body); });
    body.append(category);
    const allAssets = [...favorites.map((item) => ({ ...item, source: "favorite" })), ...promptHistory.map((item) => ({ ...item, source: "history" }))];
    const assets = allAssets.filter((item) => librarySkillFilter === "all" || (item.skillId || "auto") === librarySkillFilter).sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    if (!assets.length) {
      body.append(make("div", "ap-empty-state", "Le coffre est vide pour cette catégorie. Les prochains prompts générés y seront ajoutés automatiquement."));
      return;
    }
    const list = make("div", "ap-favorite-list");
    const displayLimit = accountPlan === "pro" ? libraryDisplayLimit : 10;
    assets.slice(0, displayLimit).forEach((item) => {
      const card = make("article", "ap-favorite-card");
      const skill = SKILL_META[item.skillId || "auto"] || SKILL_META.auto;
      const meta = make("small", "ap-library-skill", "");
      meta.append(MePromptIcons.create(SKILL_LUCIDE[item.skillId] || "sparkles", 13), document.createTextNode(`${skill.name} · ${item.source === "history" ? "Historique" : "Favori"}`));
      card.append(meta);
      card.append(make("strong", "", item.name || "Prompt enregistré"));
      card.append(make("p", "", item.prompt.slice(0, 280)));
      const actions = make("div", "ap-favorite-actions");
      const reuse = make("button", "ap-primary", "Réutiliser");
      reuse.type = "button";
      reuse.addEventListener("click", () => {
        const editor = activeEditor?.isConnected ? activeEditor : findEditor();
        if (!editor) {
          showError(body, "Aucune zone de saisie n’a été détectée sur cette page.");
          return;
        }
        insertEditorText(editor, item.prompt);
        closeModal();
      });
      const remove = make("button", "ap-secondary", "Supprimer");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (item.source === "history") {
          promptHistory = promptHistory.filter((historyItem) => historyItem.id !== item.id);
          await storageSet({ apPromptHistory: promptHistory });
        } else {
          favorites = favorites.filter((favoriteItem) => favoriteItem.id !== item.id);
          await storageSet({ apPromptFavorites: favorites });
        }
        await loadLocalData();
        renderFavorites(body);
      });
      actions.append(reuse, remove);
      card.append(actions);
      list.append(card);
    });
    body.append(list);
    if (accountPlan === "pro" && assets.length > displayLimit) {
      const more = make("button", "ap-secondary", `Afficher les 200 suivants (${assets.length - displayLimit} restants)`);
      more.type = "button";
      more.addEventListener("click", () => { libraryDisplayLimit += 200; renderFavorites(body); });
      body.append(more);
    }
  }

  async function exportPromptLibrary() {
    const stored = await storageGet(["apPromptHistory", "apPromptFavorites"]);
    const combined = [...(stored.apPromptFavorites || []), ...(stored.apPromptHistory || [])];
    const unique = [...new Map(combined.filter((item) => item?.prompt).map((item) => [item.prompt, item])).values()];
    const file = new Blob([JSON.stringify({ format: "meprompt-library", version: 1, exportedAt: new Date().toISOString(), prompts: unique }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meprompt-coffre-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function renderProfiles(body) {
    body.replaceChildren();
    body.append(make("h3", "ap-panel-title", "Profils métiers"));
    body.append(make("p", "ap-panel-description", "Ajoutez des consignes récurrentes : rôle, ton, contraintes ou habitudes de travail."));

    const selectorRow = make("div", "ap-profile-manage-row");
    const selector = document.createElement("select");
    selector.className = "ap-profile-select";
    const blank = document.createElement("option");
    blank.value = "";
    blank.textContent = "Nouveau profil";
    selector.append(blank);
    profiles.forEach((profile) => {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = profile.name;
      selector.append(option);
    });
    selector.value = editingProfileId;
    selector.addEventListener("change", () => {
      editingProfileId = selector.value;
      renderProfiles(body);
    });
    const newButton = make("button", "ap-secondary", "Nouveau");
    newButton.type = "button";
    newButton.disabled = accountPlan !== "pro" && profiles.length >= 1;
    if (newButton.disabled) newButton.title = "Le forfait Gratuit comprend un seul profil.";
    newButton.addEventListener("click", () => {
      editingProfileId = "";
      renderProfiles(body);
    });
    selectorRow.append(selector, newButton);
    body.append(selectorRow);

    const profile = profiles.find((item) => item.id === editingProfileId) || { name: "", role: "", tone: "", constraints: "" };
    const form = make("div", "ap-profile-form");
    const fields = [
      ["name", "Nom du profil", "Ex. Conseiller clientèle"],
      ["role", "Rôle habituel", "Ex. Tu es un conseiller qui répond aux clients d’une boutique."],
      ["tone", "Ton souhaité", "Ex. Chaleureux, simple et professionnel."],
      ["constraints", "Contraintes habituelles", "Ex. Réponses courtes, pas de jargon, ne rien inventer."],
    ];
    const controls = {};
    fields.forEach(([key, label, placeholder]) => {
      const field = make("label", "ap-profile-field");
      field.append(make("span", "", label));
      const control = key === "name" ? document.createElement("input") : document.createElement("textarea");
      control.className = "ap-profile-input";
      control.maxLength = key === "name" ? 80 : 700;
      control.placeholder = placeholder;
      control.value = profile[key] || "";
      controls[key] = control;
      field.append(control);
      form.append(field);
    });
    body.append(form);
    const message = make("p", "ap-action-status", "");
    message.setAttribute("aria-live", "polite");
    body.append(message);
    const actions = make("div", "ap-profile-actions");
    const save = make("button", "ap-primary", "Enregistrer le profil");
    save.type = "button";
    save.addEventListener("click", async () => {
      const value = Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, control.value.trim()]));
      if (!value.name || !value.role) {
        message.textContent = "Indiquez au minimum un nom et un rôle.";
        return;
      }
      if (accountPlan !== "pro" && !editingProfileId && profiles.length >= 1) {
        message.textContent = "Le forfait Gratuit comprend un profil. MePrompt Pro permet d’en enregistrer davantage.";
        return;
      }
      const id = editingProfileId || crypto.randomUUID();
      const saved = { id, ...value };
      profiles = editingProfileId ? profiles.map((item) => item.id === id ? saved : item) : [...profiles, saved];
      activeProfileId = id;
      editingProfileId = id;
      await storageSet({ apProfiles: profiles, apActiveProfileId: id });
      renderProfiles(body);
      body.querySelector(".ap-action-status").textContent = "Profil enregistré et sélectionné pour les prochaines optimisations.";
    });
    actions.append(save);
    if (editingProfileId) {
      const remove = make("button", "ap-secondary", "Supprimer le profil");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        profiles = profiles.filter((item) => item.id !== editingProfileId);
        if (activeProfileId === editingProfileId) activeProfileId = "";
        editingProfileId = "";
        await storageSet({ apProfiles: profiles, apActiveProfileId: activeProfileId });
        renderProfiles(body);
      });
      actions.append(remove);
    }
    body.append(actions);
  }

  function renderQuestions(body, result, payload) {
    body.replaceChildren();
    appendSkillBanner(body, result.detectedSkill || selectedSkillId);
    body.append(createAuditCard(result.audit || auditPromptLocal(lastDraft)));
    const direction = make("section", "ap-direction");
    const english = questionLanguage === "anglais";
    direction.append(make("div", "ap-section-label", english ? "STRATEGIC DIRECTION" : "DIRECTION STRATÉGIQUE"));
    direction.append(make("p", "", result.direction));
    if (result.quota && Number.isFinite(result.quota.remaining)) {
      direction.append(make("small", "ap-quota-note", `${result.quota.remaining} optimisation${result.quota.remaining === 1 ? "" : "s"} restante${result.quota.remaining === 1 ? "" : "s"} aujourd’hui.`));
    }
    body.append(direction);

    const form = make("div", "ap-questions");
    result.questions.forEach((item, index) => {
      const card = make("section", "ap-question-card");
      const heading = make("h3", "ap-question-title");
      heading.append(make("span", "ap-question-number", `${index + 1}`), make("span", "", item.question));
      card.append(heading);
      const impact = make("p", "ap-impact", "");
      impact.append(MePromptIcons.create("lightbulb", 14), document.createTextNode(`${english ? "Why this question" : "Pourquoi cette question"} : ${item.impact}`));
      card.append(impact);

      const options = make("div", "ap-options");
      options.setAttribute("role", "group");
      options.setAttribute("aria-label", item.question);
      item.options.forEach((option) => {
        const optionText = typeof option === "string" ? option : `${option.label} — ${option.explanation}`;
        const separator = optionText.indexOf(" — ");
        const optionTitle = separator >= 0 ? optionText.slice(0, separator) : optionText;
        const optionExplanation = separator >= 0 ? optionText.slice(separator + 3) : "";
        const button = make("button", "ap-option");
        button.type = "button";
        button.dataset.label = optionText;
        button.setAttribute("aria-pressed", "false");
        button.append(make("span", "ap-option-title", optionTitle));
        if (optionExplanation) button.append(make("span", "ap-option-explanation", optionExplanation));
        button.addEventListener("click", () => {
          const wasSelected = button.getAttribute("aria-pressed") === "true";
          options.querySelectorAll(".ap-option").forEach((other) => {
            other.setAttribute("aria-pressed", "false");
            other.classList.remove("ap-selected");
          });
          if (!wasSelected) {
            button.setAttribute("aria-pressed", "true");
            button.classList.add("ap-selected");
          }
        });
        options.append(button);
      });
      card.append(options);
      const freeText = document.createElement("textarea");
      freeText.className = "ap-free-text";
      freeText.rows = 2;
      freeText.maxLength = 2000;
      freeText.placeholder = english ? "Or add your own answer (optional)…" : "Ou précisez votre réponse (facultatif)…";
      freeText.setAttribute("aria-label", `Réponse libre : ${item.question}`);
      card.append(freeText);
      card.dataset.questionId = String(item.id);
      form.append(card);
    });
    body.append(form);

    const footer = make("div", "ap-footer");
    footer.append(make("span", "ap-footnote", english ? "Answer the useful questions; leave the others blank." : "Répondez aux questions utiles ; vous pouvez laisser les autres vides."));
    const continueButton = make("button", "ap-primary", english ? "Generate my prompt" : "Générer mon prompt");
    continueButton.type = "button";
    continueButton.addEventListener("click", () => {
      const currentAnswers = [...form.querySelectorAll(".ap-question-card")].map((card) => {
        const selected = card.querySelector(".ap-option[aria-pressed='true']")?.dataset.label || "";
        const free = card.querySelector(".ap-free-text")?.value.trim() || "";
        const value = [selected, free].filter(Boolean).join(" — ");
        return { id: Number(card.dataset.questionId), value };
      }).filter((answer) => answer.value);

      if (!currentAnswers.length) {
        showError(body, "Choisissez au moins une option ou saisissez une réponse pour continuer.");
        return;
      }
      clarificationAnswers = clarificationAnswers.concat(currentAnswers);
      requestAndRender(body, { ...payload, draft: lastDraft, answers: clarificationAnswers });
    });
    footer.append(continueButton);
    body.append(footer);
  }

  function showError(body, message, retry) {
    body.replaceChildren();
    const errorBox = make("div", "ap-error");
    errorBox.setAttribute("role", "alert");
    errorBox.append(make("div", "ap-error-icon", "!"), make("p", "", message));
    body.append(errorBox);
    const actions = make("div", "ap-footer");
    const close = make("button", "ap-secondary", "Fermer");
    close.type = "button";
    close.addEventListener("click", closeModal);
    actions.append(close);
    if (retry) {
      const button = make("button", "ap-primary", "Réessayer");
      button.type = "button";
      button.addEventListener("click", retry);
      actions.append(button);
    }
    body.append(actions);
  }

  observeOpenRoots(document.documentElement);
  observer.observe(document.documentElement, observeOptions);
  const conversationObserverRoot = document.body || document.documentElement;
  responseObserver.observe(conversationObserverRoot, { childList: true, subtree: true, characterData: true });
  window.addEventListener("popstate", () => {
    lastFloatingOutlineSignature = "";
    syncTrigger();
    syncResponseTools();
  });
  installLocalProtections();
  loadLocalData().then(() => {
    updateSkillPills();
    syncResponseTools();
  }).catch(() => {});
  loadPrivacySettings().catch(() => {});
  const extensionApi = typeof browser !== "undefined" ? browser : chrome;
  extensionApi.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.apPlan || changes.apLicenseKey) {
      const nextPlan = changes.apPlan?.newValue ?? accountPlan;
      const nextKey = changes.apLicenseKey?.newValue ?? licenseKey;
      accountPlan = nextPlan === "pro" && typeof nextKey === "string" && Boolean(nextKey.trim()) ? "pro" : "free";
      licenseKey = accountPlan === "pro" ? nextKey : "";
      if (accountPlan === "free") selectedSkillId = "auto";
      updateSkillPills();
      syncResponseTools();
    }
    if (changes.apPrivacyShieldEnabled) privacyShieldEnabled = changes.apPrivacyShieldEnabled.newValue !== false;
    if (changes.apSensitiveTerms) {
      sensitiveTerms = Array.isArray(changes.apSensitiveTerms.newValue) ? changes.apSensitiveTerms.newValue.filter((term) => typeof term === "string" && term.trim()).slice(0, 100).sort((a, b) => b.length - a.length) : [];
    }
    if (changes.apAnswerBasket) {
      answerBasket = Array.isArray(changes.apAnswerBasket.newValue) ? changes.apAnswerBasket.newValue.slice(0, 10) : [];
      updateBasketBadge();
      if (activeTab === "basket" && modalBody) renderAnswerBasket(modalBody);
    }
    if (changes.apChatBookmarks) {
      chatBookmarks = changes.apChatBookmarks.newValue && typeof changes.apChatBookmarks.newValue === "object" ? changes.apChatBookmarks.newValue : {};
      lastFloatingOutlineSignature = "";
      syncFloatingChatOutline(findConversationMessages());
    }
  });
  extensionApi.runtime.onMessage.addListener((message) => {
    if (message?.type !== "MEPROMPT_SET_PRIVACY_MAP" || !Array.isArray(message.entries)) return undefined;
    message.entries.filter((entry) => Array.isArray(entry) && entry.length === 2 && typeof entry[0] === "string" && entry[0].length <= 500 && typeof entry[1] === "string" && entry[1].length <= 80).slice(0, 50).forEach(([original, token]) => privacyMap.set(original, token));
    return undefined;
  });
  window.addEventListener("keydown", (event) => {
    if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "p" && !root.querySelector(".ap-overlay")) {
      event.preventDefault();
      beginOptimization();
    }
  });
  window.addEventListener("resize", scheduleTriggerSync, { passive: true });
  window.addEventListener("scroll", (event) => {
    if (event.target instanceof Element && event.target.closest(`#${ROOT_ID}`)) return;
    scheduleTriggerSync();
    if (!scrollActiveRaf) {
      scrollActiveRaf = window.requestAnimationFrame(() => {
        scrollActiveRaf = 0;
        updateActiveOutlineOnScroll();
      });
    }
    clearTimeout(scrollOutlineTimer);
    scrollOutlineTimer = window.setTimeout(() => {
      scrollOutlineTimer = 0;
      syncFloatingChatOutline(findConversationMessages());
      updateActiveOutlineOnScroll();
    }, 260);
  }, { passive: true, capture: true });
  syncTrigger();
  syncResponseTools();
})();
