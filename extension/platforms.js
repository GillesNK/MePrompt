(() => {
  const DEFAULT_THINKING_SELECTOR = ".ds-think-content, [class*='ds-think' i], [data-testid*='think' i], [data-testid*='thought' i], [data-thinking='true'], [data-is-thinking='true']";

  const CLAUDE_USER_SELECTOR = "[data-testid='user-message'], .font-user-message, [data-testid*='user-turn' i], [data-testid*='human-turn' i]";
  const CLAUDE_ASSISTANT_SELECTOR = ".font-claude-message, .font-claude-response, .font-claude-response-body, [data-testid='assistant-message'], .standard-markdown, .progressive-markdown";
  const CLAUDE_TURN_SELECTOR = "[data-test-render-count], [data-testid='chat-message'], [data-testid*='conversation-turn' i]";
  const CLAUDE_ACTION_SELECTOR = "button[data-testid='action-bar-copy'], button[data-testid='action-bar-retry'], button[aria-label*='Copy' i], button[aria-label*='Copier' i], button[aria-label*='feedback' i]";

  function matchesDomain(hostname, domain) {
    return hostname === domain || hostname.endsWith(`.${domain}`);
  }

  function isExcludedChrome(node) {
    return Boolean(node.closest("nav, header, footer, form[role='search'], [role='navigation']"));
  }

  function extractBySelectors(config, helpers) {
    const { queryAllOpenRoots, isVisibleConversationNode, messageText, sortConversationEntries } = helpers;
    const entries = [];
    const seen = new Set();

    const add = (node, speaker) => {
      if (!(node instanceof HTMLElement) || seen.has(node) || isExcludedChrome(node)) return;
      if (!isVisibleConversationNode(node)) return;
      const text = messageText(node).trim();
      if (!text) return;
      seen.add(node);
      entries.push({ node, speaker, text });
    };

    if (config.turn) {
      const turns = queryAllOpenRoots(config.turn).filter((node) => (
        isVisibleConversationNode(node) && !isExcludedChrome(node) && !node.parentElement?.closest(config.turn)
      ));
      turns.forEach((turn) => {
        const userNode = config.user ? turn.querySelector(config.user) : null;
        const assistantNode = config.assistant ? turn.querySelector(config.assistant) : null;
        if (userNode && (!assistantNode || !userNode.contains(assistantNode))) {
          add(userNode, "Utilisateur");
        }
        if (assistantNode && (!userNode || !assistantNode.contains(userNode))) {
          add(assistantNode, "Assistant");
        } else if (!userNode && !assistantNode && config.defaultTurnRole) {
          add(turn, config.defaultTurnRole);
        }
      });
    }

    if (config.user) {
      const users = queryAllOpenRoots(config.user).filter((node) => (
        isVisibleConversationNode(node) && !isExcludedChrome(node)
      )).filter((node, _, all) => !all.some((other) => other !== node && other.contains(node)));
      users.forEach((node) => {
        if (![...seen].some((s) => s.contains(node) || node.contains(s))) add(node, "Utilisateur");
      });
    }

    if (config.assistant) {
      const assistants = queryAllOpenRoots(config.assistant).filter((node) => (
        isVisibleConversationNode(node) && !isExcludedChrome(node)
      )).filter((node, _, all) => !all.some((other) => other !== node && other.contains(node)));
      assistants.forEach((node) => {
        if (![...seen].some((s) => s.contains(node) || node.contains(s))) add(node, "Assistant");
      });
    }

    return sortConversationEntries(entries);
  }

  function detectStructuralChatTurns(helpers) {
    const { queryAllOpenRoots, isVisibleConversationNode, messageText, sortConversationEntries, rootId } = helpers;
    const main = document.querySelector("[role='main']") || document.querySelector("main")
      || document.querySelector("#root") || document.querySelector("#app") || document.body;
    if (!(main instanceof HTMLElement)) return [];

    const actionButtons = queryAllOpenRoots("button, [role='button']").filter((btn) => {
      if (!(btn instanceof HTMLElement) || btn.closest(`#${rootId}, nav, header, footer, form, pre, code`)) return false;
      if (!main.contains(btn)) return false;
      const label = [
        btn.getAttribute("data-testid"),
        btn.getAttribute("aria-label"),
        btn.getAttribute("title"),
      ].filter(Boolean).join(" ").toLowerCase();
      return /\b(copy|copier|retry|regenerate|thumbs|like|dislike|feedback)\b|action-bar-copy|copy-turn-action-button/.test(label);
    });
    if (!actionButtons.length) return [];

    // Locate the repeating container whose children represent individual turns.
    const containerVotes = new Map();
    actionButtons.forEach((btn) => {
      let node = btn.parentElement;
      for (let depth = 0; node && node !== main && depth < 9; depth += 1, node = node.parentElement) {
        const parent = node.parentElement;
        if (!parent || parent === document.body || parent.closest("nav, header, footer, form")) continue;
        const siblingCount = [...parent.children].filter((child) => child instanceof HTMLElement && !child.closest(`#${rootId}, form, nav, header, footer`)).length;
        if (siblingCount >= 2) {
          containerVotes.set(parent, (containerVotes.get(parent) || 0) + 1);
        }
      }
    });

    const rankedContainers = [...containerVotes.entries()].sort((a, b) => b[1] - a[1]);
    const listContainer = rankedContainers[0]?.[0];
    if (!listContainer) return [];

    // Phase 1: collect all turn candidates in full document order before classifying.
    const candidates = [...listContainer.children].filter((child) => {
      if (!(child instanceof HTMLElement) || isExcludedChrome(child)) return false;
      if (!isVisibleConversationNode(child)) return false;
      return Boolean(messageText(child).trim());
    });
    if (!candidates.length) return [];

    // Phase 2: classify all turns coherently using explicit signals + alternating sequence context.
    const roles = candidates.map((child) => {
      const hasAction = actionButtons.some((btn) => child.contains(btn));
      const hasAssistantFormatting = Boolean(child.querySelector("pre, table, h1, h2, h3, ul, ol, .markdown, [class*='markdown' i]"));
      const hasUserHint = Boolean(child.querySelector("[data-testid*='user' i], [data-message-author-role='user'], [class*='user' i]"));
      if (hasUserHint && !hasAction) return "Utilisateur";
      if (hasAction || hasAssistantFormatting) return "Assistant";
      return null;
    });

    for (let i = 0; i < roles.length; i += 1) {
      if (roles[i]) continue;
      const prev = i > 0 ? roles[i - 1] : null;
      const next = i + 1 < roles.length ? roles[i + 1] : null;
      if (next === "Assistant") roles[i] = "Utilisateur";
      else if (prev === "Utilisateur") roles[i] = "Assistant";
      else if (prev === "Assistant") roles[i] = "Utilisateur";
      else roles[i] = "Utilisateur";
    }

    const entries = candidates.map((child, idx) => ({
      node: child,
      speaker: roles[idx],
      text: messageText(child).trim(),
    })).filter((entry) => entry.text);

    return sortConversationEntries(entries);
  }

  function extractChatGpt(helpers) {
    const { queryAllOpenRoots, isVisibleConversationNode, messageText, sortConversationEntries } = helpers;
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

  function extractClaude(helpers) {
    const { queryAllOpenRoots, isVisibleConversationNode, messageText, sortConversationEntries } = helpers;
    const entries = [];
    const seen = new Set();

    const addEntry = (node, speaker) => {
      if (!(node instanceof HTMLElement) || seen.has(node) || isExcludedChrome(node)) return;
      if (!isVisibleConversationNode(node)) return;
      const text = messageText(node).trim();
      if (!text) return;
      seen.add(node);
      entries.push({ node, speaker, text });
    };

    const userNodes = queryAllOpenRoots(CLAUDE_USER_SELECTOR)
      .filter((node) => isVisibleConversationNode(node) && !isExcludedChrome(node))
      .filter((node, _, all) => !all.some((other) => other !== node && other.contains(node)));

    const assistantNodes = queryAllOpenRoots(CLAUDE_ASSISTANT_SELECTOR)
      .filter((node) => isVisibleConversationNode(node) && !isExcludedChrome(node))
      .filter((node, _, all) => !all.some((other) => other !== node && other.contains(node)))
      .filter((node) => !userNodes.some((u) => node.contains(u) || u.contains(node)));

    const turns = queryAllOpenRoots(CLAUDE_TURN_SELECTOR)
      .filter((node) => isVisibleConversationNode(node) && !isExcludedChrome(node))
      .filter((node) => !node.parentElement?.closest(CLAUDE_TURN_SELECTOR));

    turns.forEach((turn) => {
      const innerUser = userNodes.find((u) => turn.contains(u));
      const innerAssistants = assistantNodes.filter((a) => turn.contains(a));
      const hasActionBar = Boolean(turn.querySelector(CLAUDE_ACTION_SELECTOR));
      const isStreamingNode = Boolean(turn.matches("[data-is-streaming]") || turn.querySelector("[data-is-streaming]"));

      if (innerUser && !innerAssistants.length && !hasActionBar) {
        addEntry(innerUser, "Utilisateur");
        return;
      }
      if (innerAssistants.length || hasActionBar || isStreamingNode) {
        if (innerUser) addEntry(innerUser, "Utilisateur");
        if (innerAssistants.length === 1) {
          addEntry(innerAssistants[0], "Assistant");
        } else if (innerAssistants.length > 1) {
          innerAssistants.forEach((a) => addEntry(a, "Assistant"));
        } else if (!innerUser) {
          addEntry(turn, "Assistant");
        }
        return;
      }
      // A turn block inside data-test-render-count with no assistant markers is a user prompt.
      addEntry(turn, "Utilisateur");
    });

    userNodes.forEach((node) => {
      if (![...seen].some((s) => s.contains(node) || node.contains(s))) addEntry(node, "Utilisateur");
    });
    assistantNodes.forEach((node) => {
      if (![...seen].some((s) => s.contains(node) || node.contains(s))) {
        const turn = node.closest(CLAUDE_TURN_SELECTOR);
        const target = turn && !userNodes.some((u) => turn.contains(u)) ? turn : node;
        addEntry(target, "Assistant");
      }
    });

    if (entries.length) return sortConversationEntries(entries);
    return detectStructuralChatTurns(helpers);
  }

  function extractDeepSeek(helpers) {
    const { queryAllOpenRoots, isVisibleConversationNode, messageText, sortConversationEntries } = helpers;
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

    if (entries.length) return sortConversationEntries(entries);
    return detectStructuralChatTurns(helpers);
  }

  // All 51 supported platforms from PLATEFORMES.md / manifest.json.
  const PLATFORMS = [
    {
      id: "chatgpt",
      name: "ChatGPT",
      domains: ["chatgpt.com"],
      mode: "chat",
      editors: ["#prompt-textarea", "[contenteditable='true'][data-placeholder]"],
      toolbarSelector: "button[data-testid='copy-turn-action-button']",
      turnContainerSelector: "article[data-testid^='conversation-turn-'], div[data-testid^='conversation-turn-']",
      stopSelectors: ["button[data-testid='stop-button']"],
      extract: extractChatGpt,
    },
    {
      id: "claude",
      name: "Claude",
      domains: ["claude.ai"],
      mode: "chat",
      editors: [
        "div.ProseMirror[contenteditable='true']",
        "div.ProseMirror[contenteditable='plaintext-only']",
        "[data-testid='chat-input']",
        "[data-testid='chat-input-ssr']",
        "[contenteditable='true'][data-testid*='composer' i]",
        "[contenteditable='plaintext-only'][data-testid*='composer' i]",
        "[contenteditable='true'][data-placeholder]",
        "[contenteditable='plaintext-only'][data-placeholder]",
        "[role='textbox'][data-testid*='composer' i]",
        "[role='textbox'][contenteditable='true']",
        "textarea[placeholder]",
      ],
      toolbarSelector: "button[data-testid='action-bar-copy']",
      turnContainerSelector: CLAUDE_TURN_SELECTOR,
      thinkingSelector: "[data-testid*='think' i], [data-testid*='thought' i], [data-is-thinking='true']",
      stopSelectors: ["button[aria-label*='Stop Response' i]", "button[data-testid='stop-button']"],
      extract: extractClaude,
    },
    {
      id: "deepseek",
      name: "DeepSeek",
      domains: ["deepseek.com"],
      mode: "chat",
      editors: [
        "textarea",
        ".ds-textarea textarea",
        ".ds-textarea",
        "[data-slate-editor='true']",
        "[contenteditable='true'][role='textbox']",
      ],
      turnContainerSelector: ".ds-message",
      thinkingSelector: ".ds-think-content, [class*='ds-think' i]",
      stopSelectors: [".ds-icon-button[class*='stop' i]", "button[aria-label*='Stop' i]"],
      extract: extractDeepSeek,
    },
    {
      id: "gemini",
      name: "Gemini",
      domains: ["gemini.google.com"],
      mode: "chat",
      editors: ["rich-textarea [contenteditable='true']", ".ql-editor[contenteditable='true']", "[contenteditable='true'][aria-label*='prompt' i]"],
      turns: {
        turn: "conversation-turn, .conversation-container",
        user: "user-query, .user-query-container, [data-test-id='user-query'], .query-text",
        assistant: "model-response, response-container, .model-response-text, message-content",
      },
      stopSelectors: ["button[aria-label*='Stop' i]", "button[mattooltip*='Stop' i]"],
    },
    {
      id: "aistudio",
      name: "Google AI Studio",
      domains: ["aistudio.google.com"],
      mode: "chat",
      editors: ["ms-prompt-input-wrapper textarea", "ms-autosize-textarea textarea", "#prompt-textarea", "textarea"],
      turns: {
        turn: "ms-chat-turn",
        user: "[data-turn-role='User'], .user-prompt-container, ms-chat-turn[data-role='user']",
        assistant: "[data-turn-role='Model'], .model-prompt-container, ms-chat-turn[data-role='model']",
      },
    },
    {
      id: "google-ai-mode",
      name: "Google AI Mode",
      domains: ["google.com"],
      mode: "search",
      editors: [
        "textarea[aria-label*='Ask anything' i]",
        "input[aria-label*='Ask anything' i]",
        "[contenteditable='true'][aria-label*='Ask anything' i]",
        "[role='textbox'][aria-label*='Ask anything' i]",
        "[role='searchbox'][aria-label*='Ask anything' i]",
      ],
    },
    {
      id: "grok",
      name: "Grok",
      domains: ["grok.com"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-testid*='user' i], [class*='user-message' i], [class*='human' i]",
        assistant: "[data-testid*='assistant' i], [data-testid*='response' i], .markdown, [class*='markdown' i]",
      },
    },
    {
      id: "perplexity",
      name: "Perplexity",
      domains: ["perplexity.ai"],
      mode: "search",
      editors: ["#ask-input", "textarea[placeholder]", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "h1, [data-testid*='query' i], [class*='query-text' i]",
        assistant: ".prose, [data-testid*='answer' i], [class*='markdown' i]",
      },
    },
    {
      id: "poe",
      name: "Poe",
      domains: ["poe.com"],
      mode: "chat",
      editors: ["textarea[class*='GrowingTextArea']", "textarea"],
      turns: {
        turn: "[class*='ChatMessage_messageRow'], [class*='Message_row']",
        user: "[class*='Message_rightSideMessageBubble'], [class*='humanMessageBubble']",
        assistant: "[class*='Message_leftSideMessageBubble'], [class*='botMessageBubble'], [class*='Markdown_markdownContainer']",
      },
    },
    {
      id: "qwen",
      name: "Qwen",
      domains: ["qwen.ai"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-role='user'], [class*='user-message' i], [class*='userMessage' i]",
        assistant: "[data-role='assistant'], [class*='assistant-message' i], .markdown-body, [class*='markdown' i]",
      },
    },
    {
      id: "kimi",
      name: "Kimi",
      domains: ["kimi.com"],
      mode: "chat",
      editors: ["[contenteditable='true'][role='textbox']", "[data-lexical-editor='true']", "textarea"],
      turns: {
        user: "[class*='segment-user' i], [class*='user-message' i], [data-role='user']",
        assistant: "[class*='segment-assistant' i], [class*='assistant-message' i], .markdown, [class*='markdown' i]",
      },
    },
    {
      id: "doubao",
      name: "Doubao",
      domains: ["doubao.com"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-testid='send_message'], [class*='message-user' i]",
        assistant: "[data-testid='receive_message'], [class*='message-assistant' i], [class*='markdown' i]",
      },
    },
    {
      id: "lmarena",
      name: "LMArena",
      domains: ["lmarena.ai"],
      mode: "chat",
      editors: ["textarea[placeholder]", "textarea"],
      turns: {
        user: "[data-testid='user'], .user, [class*='user-message' i]",
        assistant: "[data-testid='bot'], .bot, .markdown-body, [class*='prose' i]",
      },
    },
    {
      id: "meta",
      name: "Meta AI",
      domains: ["meta.ai"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-testid*='user' i], [class*='user' i][class*='message' i]",
        assistant: "[data-testid*='assistant' i], [class*='assistant' i], [class*='markdown' i]",
      },
    },
    {
      id: "manus",
      name: "Manus",
      domains: ["manus.im"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-role='user'], [class*='user-message' i]",
        assistant: "[data-role='assistant'], [class*='assistant-message' i], [class*='markdown' i]",
      },
    },
    {
      id: "lovable",
      name: "Lovable",
      domains: ["lovable.dev"],
      mode: "builder",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[data-role='user'], [data-testid*='user' i], [class*='user-message' i]",
        assistant: "[data-role='assistant'], [data-testid*='assistant' i], .prose, [class*='markdown' i]",
      },
    },
    {
      id: "notebooklm",
      name: "NotebookLM",
      domains: ["notebooklm.google.com"],
      mode: "chat",
      editors: ["textarea[aria-label]", "textarea"],
      turns: {
        user: ".chat-message-pair .from-user-container, [class*='user-query' i], [data-testid*='user' i]",
        assistant: ".chat-message-pair .to-user-container, [class*='model-response' i], [class*='markdown' i]",
      },
    },
    {
      id: "genspark",
      name: "Genspark",
      domains: ["genspark.ai"],
      mode: "search",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: {
        user: "[class*='user-message' i], [class*='query' i]",
        assistant: "[class*='assistant' i], [class*='markdown' i]",
      },
    },
    {
      id: "huggingface",
      name: "Hugging Face",
      domains: ["huggingface.co"],
      mode: "chat",
      editors: ["textarea[placeholder]", "textarea"],
      turns: {
        user: "[data-message-role='user'], [class*='user' i][class*='message' i]",
        assistant: "[data-message-role='assistant'], .prose, [class*='markdown' i]",
      },
    },
    {
      id: "gigachat",
      name: "GigaChat",
      domains: ["giga.chat"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true']"],
      turns: {
        user: "[class*='user' i][class*='message' i], [data-role='user']",
        assistant: "[class*='assistant' i], [class*='markdown' i]",
      },
    },
    {
      id: "adot",
      name: "Adot AI",
      domains: ["adot.ai"],
      mode: "search",
      editors: ["textarea", "input[type='text']"],
      turns: {
        user: "[class*='query' i], [class*='user' i]",
        assistant: "[class*='answer' i], [class*='markdown' i]",
      },
    },
    {
      id: "quark",
      name: "Quark",
      domains: ["quark.cn"],
      mode: "search",
      editors: ["textarea", "[contenteditable='true']"],
      turns: {
        user: "[class*='user' i], [class*='query' i]",
        assistant: "[class*='answer' i], [class*='markdown' i]",
      },
    },
    {
      id: "character",
      name: "Character.ai",
      domains: ["character.ai"],
      mode: "chat",
      editors: ["textarea[placeholder]", "textarea"],
      turns: {
        user: "[data-testid='user-message'], [class*='user-msg' i]",
        assistant: "[data-testid='char-message'], [class*='char-msg' i], [class*='markdown' i]",
      },
    },
    {
      id: "candy",
      name: "Candy AI",
      domains: ["candy.ai"],
      mode: "chat",
      editors: ["textarea", "input[type='text']"],
      turns: { user: "[class*='user' i][class*='message' i]", assistant: "[class*='bot' i], [class*='assistant' i]" },
    },
    {
      id: "crushon",
      name: "CrushOn",
      domains: ["crushon.ai"],
      mode: "chat",
      editors: ["textarea", "[contenteditable='true']"],
      turns: { user: "[class*='user' i][class*='message' i]", assistant: "[class*='char' i], [class*='assistant' i]" },
    },
    {
      id: "janitorai",
      name: "Janitor AI",
      domains: ["janitorai.com"],
      mode: "chat",
      editors: ["textarea"],
      turns: { user: "[class*='user' i][class*='message' i]", assistant: "[class*='bot' i], [class*='assistant' i]" },
    },
    {
      id: "polybuzz",
      name: "Polybuzz",
      domains: ["polybuzz.ai"],
      mode: "chat",
      editors: ["textarea", "input[type='text']"],
      turns: { user: "[class*='user' i][class*='message' i]", assistant: "[class*='bot' i], [class*='assistant' i]" },
    },
    {
      id: "spicychat",
      name: "SpicyChat",
      domains: ["spicychat.ai"],
      mode: "chat",
      editors: ["textarea"],
      turns: { user: "[class*='user' i][class*='message' i]", assistant: "[class*='bot' i], [class*='assistant' i]" },
    },
    {
      id: "ourdream",
      name: "Ourdream.ai",
      domains: ["ourdream.ai"],
      mode: "creative",
      editors: ["textarea", "input[type='text']"],
    },
    {
      id: "cursor",
      name: "Cursor",
      domains: ["cursor.com"],
      mode: "builder",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
      turns: { user: "[data-role='user'], [class*='user' i]", assistant: "[data-role='assistant'], [class*='markdown' i]" },
    },
    {
      id: "notion",
      name: "Notion",
      domains: ["notion.so"],
      mode: "workspace",
      editors: ["[contenteditable='true'][role='textbox']", "textarea", "[placeholder*='AI' i]"],
    },
    {
      id: "gamma",
      name: "Gamma",
      domains: ["gamma.app"],
      mode: "workspace",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
    },
    {
      id: "grammarly",
      name: "Grammarly",
      domains: ["grammarly.com"],
      mode: "workspace",
      editors: ["[contenteditable='true']", "textarea"],
    },
    {
      id: "quillbot",
      name: "QuillBot",
      domains: ["quillbot.com"],
      mode: "workspace",
      editors: ["[contenteditable='true']", "textarea"],
    },
    {
      id: "midjourney",
      name: "Midjourney",
      domains: ["midjourney.com"],
      mode: "creative",
      editors: ["textarea[placeholder*='prompt' i]", "[contenteditable='true'][data-placeholder]", "textarea"],
    },
    {
      id: "canva",
      name: "Canva",
      domains: ["canva.com"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
    },
    {
      id: "capcut",
      name: "CapCut",
      domains: ["capcut.com"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
    {
      id: "civitai",
      name: "Civitai",
      domains: ["civitai.com"],
      mode: "creative",
      editors: ["textarea[name*='prompt' i]", "textarea"],
    },
    {
      id: "cutout",
      name: "Cutout.pro",
      domains: ["cutout.pro"],
      mode: "creative",
      editors: ["textarea"],
    },
    {
      id: "elevenlabs",
      name: "ElevenLabs",
      domains: ["elevenlabs.io"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
    {
      id: "freepik",
      name: "Freepik",
      domains: ["freepik.com"],
      mode: "creative",
      editors: ["textarea[placeholder*='prompt' i]", "textarea", "input[type='text']"],
    },
    {
      id: "google-labs",
      name: "Google Labs",
      domains: ["labs.google"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true'][role='textbox']"],
    },
    {
      id: "higgsfield",
      name: "Higgsfield",
      domains: ["higgsfield.ai"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
    {
      id: "klingai",
      name: "Kling AI",
      domains: ["klingai.com"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
    {
      id: "photoroom",
      name: "Photoroom",
      domains: ["photoroom.com"],
      mode: "creative",
      editors: ["textarea"],
    },
    {
      id: "pixelcut",
      name: "Pixelcut",
      domains: ["pixelcut.ai"],
      mode: "creative",
      editors: ["textarea"],
    },
    {
      id: "removebg",
      name: "Remove.bg",
      domains: ["remove.bg"],
      mode: "utility",
      editors: ["textarea"],
    },
    {
      id: "seaart",
      name: "SeaArt",
      domains: ["seaart.ai"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
    {
      id: "suno",
      name: "Suno",
      domains: ["suno.com"],
      mode: "creative",
      editors: ["textarea[placeholder]", "textarea"],
    },
    {
      id: "turboscribe",
      name: "TurboScribe",
      domains: ["turboscribe.ai"],
      mode: "utility",
      editors: ["textarea"],
    },
    {
      id: "veed",
      name: "VEED",
      domains: ["veed.io"],
      mode: "creative",
      editors: ["textarea", "[contenteditable='true']"],
    },
  ];

  function getPlatform(hostname = location.hostname) {
    const host = String(hostname || "").toLowerCase();
    return PLATFORMS.find((platform) => platform.domains.some((domain) => matchesDomain(host, domain))) || null;
  }

  function findEditorsForHost(hostname = location.hostname) {
    return getPlatform(hostname)?.editors || [];
  }

  function getThinkingSelectorForHost(hostname = location.hostname) {
    const custom = getPlatform(hostname)?.thinkingSelector;
    return custom ? `${DEFAULT_THINKING_SELECTOR}, ${custom}` : DEFAULT_THINKING_SELECTOR;
  }

  function findStopSelectorsForHost(hostname = location.hostname) {
    return getPlatform(hostname)?.stopSelectors || [];
  }

  function findActionGroupForHost(message, rootId, hostname = location.hostname) {
    const platform = getPlatform(hostname);
    if (!platform || !(message instanceof HTMLElement)) return null;

    if (platform.toolbarSelector) {
      const scope = platform.turnContainerSelector
        ? (message.closest(platform.turnContainerSelector) || message.parentElement)
        : message.parentElement;
      const anchor = scope?.querySelector(platform.toolbarSelector);
      if (anchor instanceof HTMLElement && !anchor.closest(`#${rootId}, .ap-native-response-actions`)) {
        return anchor.parentElement;
      }
    }

    if (platform.id === "deepseek") {
      const turn = message.closest(".ds-message") || message.parentElement;
      if (turn) {
        const thinkingSelector = getThinkingSelectorForHost(hostname);
        const buttons = [...turn.querySelectorAll("button, [role='button']")].filter((btn) => (
          btn instanceof HTMLElement
          && !btn.closest(`.ds-markdown, ${thinkingSelector}, #${rootId}, .ap-message-export-toolbar, .ap-native-response-actions`)
        ));
        if (buttons.length) {
          const flexGroup = buttons.map((btn) => btn.closest(".ds-flex")).find((group) => group && buttons.filter((btn) => group.contains(btn)).length >= 2);
          return flexGroup || buttons[buttons.length - 1].parentElement;
        }
      }
    }

    return null;
  }

  function findConversationMessagesForHost(helpers, hostname = location.hostname) {
    const platform = getPlatform(hostname);
    if (!platform) return null;
    if (typeof platform.extract === "function") {
      const extracted = platform.extract(helpers);
      if (extracted && extracted.length) return extracted;
    }
    if (platform.turns) {
      const extracted = extractBySelectors(platform.turns, helpers);
      if (extracted && extracted.length) return extracted;
    }
    if (platform.mode === "chat" || platform.mode === "search" || platform.mode === "builder") {
      const structural = detectStructuralChatTurns(helpers);
      if (structural && structural.length) return structural;
    }
    return null;
  }

  globalThis.MePromptPlatforms = {
    PLATFORMS,
    DEFAULT_THINKING_SELECTOR,
    getPlatform,
    findEditorsForHost,
    getThinkingSelectorForHost,
    findStopSelectorsForHost,
    findActionGroupForHost,
    findConversationMessagesForHost,
    detectStructuralChatTurns,
  };
})();
