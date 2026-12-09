(() => {
  MePromptIcons.decorate(document);
  const api = typeof browser !== "undefined" ? browser : chrome;
  const draft = document.getElementById("ap-draft");
  const output = document.getElementById("ap-output");
  const skill = document.getElementById("ap-skill");
  const offline = document.getElementById("ap-offline");
  const anti = document.getElementById("ap-anti");
  const critic = document.getElementById("ap-critic");
  const variants = document.getElementById("ap-variants");
  const generate = document.getElementById("ap-generate");
  const copy = document.getElementById("ap-copy");
  const insert = document.getElementById("ap-insert");
  const status = document.getElementById("ap-status");
  const license = document.getElementById("ap-license");
  const activate = document.getElementById("ap-activate");
  const planLabel = document.getElementById("ap-plan-label");
  const planStatus = document.getElementById("ap-plan-status");
  const filter = document.getElementById("ap-filter");
  const list = document.getElementById("ap-library-list");
  const importFile = document.getElementById("ap-import");
  const mode = document.getElementById("ap-mode");
  const density = document.getElementById("ap-density");
  const forceEnglish = document.getElementById("ap-force-english");
  const pageContextCheckbox = document.getElementById("ap-page-context");
  const pageContextLabel = document.getElementById("ap-page-context-label");
  const webSearchCheckbox = document.getElementById("ap-web-search");
  const guidedQuestions = document.getElementById("ap-guided-questions");
  const profileSelect = document.getElementById("ap-profile-select");
  const profileName = document.getElementById("ap-profile-name");
  const profileRole = document.getElementById("ap-profile-role");
  const profileTone = document.getElementById("ap-profile-tone");
  const profileConstraints = document.getElementById("ap-profile-constraints");
  const profileStatus = document.getElementById("ap-profile-status");
  const capturePage = document.getElementById("ap-capture-page");
  const clearContext = document.getElementById("ap-clear-context");
  const contextSummary = document.getElementById("ap-context-summary");
  const privacyEnabled = document.getElementById("ap-privacy-enabled");
  const sensitiveTerms = document.getElementById("ap-sensitive-terms");
  const privacyStatus = document.getElementById("ap-privacy-status");
  const styleStatus = document.getElementById("ap-style-status");
  const styleSamples = ["ap-style-sample-1", "ap-style-sample-2", "ap-style-sample-3"].map((id) => document.getElementById(id));
  const mergeFiles = document.getElementById("ap-merge-files");
  const mergeButton = document.getElementById("ap-merge-button");
  const mergeChunkSelect = document.getElementById("ap-merge-chunk");
  const mergeChunkRow = document.getElementById("ap-chunk-row");
  const mergeResult = document.getElementById("ap-merge-result");
  const mergeActions = document.getElementById("ap-merge-actions");
  const mergeStatus = document.getElementById("ap-merge-status");
  const skillLabels = { auto: "Universel", graphiste: "Graphiste", cineaste: "Cinéaste", developpeur: "Développeur", marketing: "Marketing", stratege: "Stratège" };
  let history = [];
  let favorites = [];
  let profiles = [];
  let activeProfileId = "";
  let capturedPageContext = null;
  let mergeChunks = [];
  let currentWebResults = [];
  let libraryDisplayLimit = 200;
  let accountPlan = "free";
  let licenseKey = "";
  let privacyPairs = [];

  function storageGet(keys) { return api.storage.local.get(keys); }
  function storageSet(values) { return api.storage.local.set(values); }
  function sendMessage(message) {
    if (typeof browser !== "undefined") return browser.runtime.sendMessage(message);
    return new Promise((resolve, reject) => api.runtime.sendMessage(message, (response) => {
      const error = api.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(response);
    }));
  }

  async function initialize() {
    const stored = await storageGet([
      "apOfflineMode", "apAntiHallucination", "apGenerateVariants", "apStyleRules",
      "apPromptHistory", "apPromptFavorites", "apPrivacyShieldEnabled", "apSensitiveTerms",
      "apPlan", "apLicenseKey", "apProfiles", "apActiveProfileId", "apCapturedPageContext",
      "apResponseDensity"
    ]);
    offline.checked = stored.apOfflineMode === true;
    anti.checked = stored.apAntiHallucination !== false;
    variants.checked = stored.apGenerateVariants === true;
    accountPlan = stored.apPlan === "pro" && typeof stored.apLicenseKey === "string" ? "pro" : "free";
    licenseKey = typeof stored.apLicenseKey === "string" ? stored.apLicenseKey : "";
    profiles = Array.isArray(stored.apProfiles) ? stored.apProfiles : [];
    activeProfileId = typeof stored.apActiveProfileId === "string" ? stored.apActiveProfileId : "";
    capturedPageContext = stored.apCapturedPageContext?.text ? stored.apCapturedPageContext : null;
    history = Array.isArray(stored.apPromptHistory) ? (accountPlan === "pro" ? stored.apPromptHistory : stored.apPromptHistory.slice(0, 10)) : [];
    favorites = Array.isArray(stored.apPromptFavorites) ? (accountPlan === "pro" ? stored.apPromptFavorites : stored.apPromptFavorites.slice(0, 10)) : [];
    document.getElementById("ap-export").hidden = accountPlan !== "pro";
    document.getElementById("ap-import-button").hidden = accountPlan !== "pro";
    document.querySelectorAll(".ap-pro-feature").forEach((element) => { element.hidden = accountPlan !== "pro"; });
    density.value = accountPlan === "pro" && ["concise", "actionable", "detailed"].includes(stored.apResponseDensity) ? stored.apResponseDensity : "actionable";
    [...density.options].forEach((option) => { option.disabled = accountPlan !== "pro" && option.value !== "actionable"; });
    privacyEnabled.checked = stored.apPrivacyShieldEnabled !== false;
    sensitiveTerms.value = Array.isArray(stored.apSensitiveTerms) ? stored.apSensitiveTerms.join("\n") : "";
    styleStatus.textContent = typeof stored.apStyleRules === "string" && stored.apStyleRules ? "Une empreinte de style est enregistrée." : "";
    renderProfiles();
    refreshContext();
    license.value = licenseKey;
    planLabel.textContent = accountPlan === "pro" ? "MePrompt Pro" : "MePrompt Gratuit";
    planStatus.textContent = accountPlan === "pro" ? "Sans quota quotidien · Tous les Skills et outils Pro" : "10 optimisations IA sur 24 h · Auto · 1 profil";
    [...skill.options].forEach((option) => { option.disabled = accountPlan !== "pro" && option.value !== "auto"; });
    if (accountPlan !== "pro") skill.value = "auto";
    critic.disabled = accountPlan !== "pro";
    variants.disabled = accountPlan !== "pro";
    anti.disabled = false;
    privacyPairs = [];
    renderLibrary();
    return stored;
  }

  function anonymize(value) {
    const shieldOn = privacyPairs.shieldOn;
    if (accountPlan !== "pro" || !shieldOn || typeof value !== "string") return value;
    let output = value;
    const patterns = [
      ["CLE_API", /\b(?:sk-[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{15,})\b/g],
      ["EMAIL", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
      ["TEL", /(?<!\w)\+?\d[\d ().-]{7,}\d(?!\w)/g],
    ];
    patterns.forEach(([category, regex]) => { output = output.replace(regex, (match) => {
      if (category === "TEL") { const digits = match.replace(/\D/g, "").length; if (digits < 9 || digits > 15) return match; }
      const token = `[${category}_${privacyPairs.length + 1}]`; privacyPairs.push([match, token]); return token;
    }); });
    const storedTerms = privacyPairs.terms || [];
    storedTerms.sort((a, b) => b.length - a.length).forEach((term) => {
      if (term.length < 2) return;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      output = output.replace(new RegExp(escaped, "gi"), (match) => { const token = `[PRIVE_${privacyPairs.length + 1}]`; privacyPairs.push([match, token]); return token; });
    });
    return output;
  }

  function restorePrivateValues(value) {
    return privacyPairs.reduce((text, [original, token]) => text.replaceAll(token, original), value);
  }

  function renderProfiles() {
    const previous = profileSelect.value;
    profileSelect.replaceChildren();
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Aucun profil";
    profileSelect.append(none);
    profiles.forEach((profile) => {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = profile.name;
      profileSelect.append(option);
    });
    profileSelect.value = profiles.some((profile) => profile.id === activeProfileId) ? activeProfileId : (previous || "");
    const selected = profiles.find((profile) => profile.id === profileSelect.value);
    profileName.value = selected?.name || "";
    profileRole.value = selected?.role || "";
    profileTone.value = selected?.tone || "";
    profileConstraints.value = selected?.constraints || "";
  }

  async function refreshContext() {
    const stored = await storageGet("apCapturedPageContext");
    capturedPageContext = stored.apCapturedPageContext?.text ? stored.apCapturedPageContext : null;
    if (capturedPageContext) {
      const label = `Enregistré : ${capturedPageContext.title || capturedPageContext.url} · ${capturedPageContext.text.length.toLocaleString()} caractères`;
      contextSummary.textContent = label;
      pageContextLabel.textContent = capturedPageContext.title || capturedPageContext.url;
    } else {
      contextSummary.textContent = "Aucune page capturée.";
      pageContextLabel.textContent = "Aucune page capturée.";
    }
  }

  function analyzeWritingStyle(samples) {
    const text = samples.join("\n\n");
    const sentences = text.split(/[.!?…]+\s*/).map((part) => part.trim()).filter(Boolean);
    const avgWords = sentences.reduce((sum, sentence) => sum + sentence.split(/\s+/).filter(Boolean).length, 0) / Math.max(1, sentences.length);
    const lower = text.toLocaleLowerCase("fr");
    const formal = (lower.match(/\b(vous|veuillez|cordialement|madame|monsieur)\b/g) || []).length;
    const casual = (lower.match(/\b(tu|toi|ton|ta|tes|salut|coucou)\b/g) || []).length;
    const sentenceStyle = avgWords < 14 ? "phrases courtes et directes" : avgWords > 24 ? "phrases développées" : "phrases de longueur moyenne";
    const register = formal > casual * 1.4 ? "registre plutôt formel" : casual > formal * 1.4 ? "registre plutôt conversationnel" : "registre professionnel naturel";
    return `Style rédactionnel observé : ${sentenceStyle}; ${register}; rythme varié; ponctuation sobre. Imite le rythme et le niveau de formalité, pas le contenu ni les détails privés des exemples.`.slice(0, 1800);
  }

  offline.addEventListener("change", () => storageSet({ apOfflineMode: offline.checked }));
  anti.addEventListener("change", () => storageSet({ apAntiHallucination: anti.checked }));
  variants.addEventListener("change", () => storageSet({ apGenerateVariants: variants.checked }));
  density.addEventListener("change", () => storageSet({ apResponseDensity: density.value }));
  filter.addEventListener("change", () => { libraryDisplayLimit = 200; renderLibrary(); });
  profileSelect.addEventListener("change", async () => {
    activeProfileId = profileSelect.value;
    await storageSet({ apActiveProfileId: activeProfileId });
    renderProfiles();
  });
  document.getElementById("ap-profile-save").addEventListener("click", async () => {
    const name = profileName.value.trim();
    const role = profileRole.value.trim();
    if (!name || !role) {
      profileStatus.textContent = "Indiquez au minimum un nom et un rôle.";
      return;
    }
    if (accountPlan !== "pro" && !activeProfileId && profiles.length >= 1) {
      profileStatus.textContent = "Le forfait Gratuit comprend un seul profil.";
      return;
    }
    const id = activeProfileId || crypto.randomUUID();
    const saved = { id, name, role, tone: profileTone.value.trim(), constraints: profileConstraints.value.trim() };
    profiles = activeProfileId ? profiles.map((profile) => profile.id === id ? saved : profile) : [...profiles, saved];
    activeProfileId = id;
    await storageSet({ apProfiles: profiles, apActiveProfileId: id });
    renderProfiles();
    profileStatus.textContent = "Profil enregistré et sélectionné.";
  });
  document.getElementById("ap-profile-remove").addEventListener("click", async () => {
    if (!activeProfileId) {
      profileStatus.textContent = "Sélectionnez un profil à supprimer.";
      return;
    }
    profiles = profiles.filter((profile) => profile.id !== activeProfileId);
    activeProfileId = "";
    await storageSet({ apProfiles: profiles, apActiveProfileId: "" });
    renderProfiles();
    profileStatus.textContent = "Profil supprimé.";
  });
  capturePage.addEventListener("click", async () => {
    capturePage.disabled = true;
    contextSummary.textContent = "Lecture de la page…";
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("Onglet actif introuvable.");
      const [capture] = await api.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const clone = document.body.cloneNode(true);
          clone.querySelectorAll("script,style,noscript,nav,header,footer,aside,button,input,textarea,select,[aria-hidden='true']").forEach((node) => node.remove());
          const text = (clone.innerText || clone.textContent || "").replace(/\n[ \t]+/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
          return { title: document.title || "Page capturée", url: location.href, text: text.slice(0, 20000) };
        },
      });
      if (!capture?.result?.text) throw new Error("Aucun texte lisible n’a été trouvé.");
      await storageSet({ apCapturedPageContext: { ...capture.result, capturedAt: new Date().toISOString() } });
      await refreshContext();
      contextSummary.textContent = `Contexte capturé : ${capturedPageContext.title || capturedPageContext.url}.`;
    } catch (error) {
      contextSummary.textContent = error?.message || "Capture impossible.";
    } finally {
      capturePage.disabled = false;
    }
  });
  clearContext.addEventListener("click", async () => {
    await storageGet(["apCapturedPageContext"]);
    await storageSet({ apCapturedPageContext: null });
    await refreshContext();
  });
  document.getElementById("ap-save-privacy").addEventListener("click", async () => {
    const terms = [...new Set(sensitiveTerms.value.split(/\r?\n/).map((term) => term.trim()).filter((term) => term.length >= 2))].slice(0, 100);
    await storageSet({ apPrivacyShieldEnabled: privacyEnabled.checked, apSensitiveTerms: terms });
    privacyStatus.textContent = `Réglages enregistrés : ${privacyEnabled.checked ? "bouclier actif" : "bouclier désactivé"}, ${terms.length} terme(s).`;
  });
  document.getElementById("ap-save-style").addEventListener("click", async () => {
    const samples = styleSamples.map((field) => field.value.trim()).filter(Boolean);
    if (samples.length < 2 || samples.some((sample) => sample.length < 80)) {
      styleStatus.textContent = "Ajoutez au moins deux textes d’au moins 80 caractères.";
      return;
    }
    await storageSet({ apStyleRules: analyzeWritingStyle(samples) });
    styleStatus.textContent = `Empreinte enregistrée (${samples.length} exemples analysés localement).`;
  });

  activate.addEventListener("click", async () => {
    const key = license.value.trim();
    activate.disabled = true;
    planStatus.textContent = "Vérification de la licence…";
    try {
      const result = await sendMessage({ type: "MEPROMPT_CHECK_PLAN", licenseKey: key });
      if (!result?.ok) throw new Error(result?.error || "Vérification impossible.");
      accountPlan = result.data.plan === "pro" ? "pro" : "free";
      licenseKey = accountPlan === "pro" ? key : "";
      await storageSet({ apPlan: accountPlan, apLicenseKey: licenseKey });
      planStatus.textContent = accountPlan === "pro" ? "Licence Pro activée sur cet appareil." : "Cette clé n’est pas reconnue. Le compte reste Gratuit.";
      await initialize();
    } catch (error) {
      planStatus.textContent = error.message || "Le serveur est indisponible. Réessayez.";
    } finally { activate.disabled = false; }
  });

  async function performGenerate(previousAnswers = []) {
    const text = draft.value.trim();
    if (text.length < 3) { status.textContent = "Écrivez une demande d’au moins trois caractères."; draft.focus(); return; }
    generate.disabled = true;
    guidedQuestions.hidden = true;
    status.textContent = offline.checked ? "Création locale du prompt…" : "Optimisation en cours…";
    try {
      const stored = await initialize();
      privacyPairs = [];
      privacyPairs.shieldOn = stored.apPrivacyShieldEnabled !== false;
      privacyPairs.terms = Array.isArray(stored.apSensitiveTerms) ? stored.apSensitiveTerms.filter((term) => typeof term === "string" && term.length >= 2) : [];
      const safeDraft = anonymize(text);
      let webContext = [];
      if (accountPlan === "pro" && webSearchCheckbox.checked && !offline.checked) {
        status.textContent = "Recherche de trois sources web…";
        const search = await sendMessage({ type: "MEPROMPT_WEB_SEARCH", query: safeDraft.slice(0, 300) });
        if (!search?.ok) throw new Error(search?.error || "Recherche web impossible.");
        webContext = search.results;
        currentWebResults = webContext;
      }
      const profile = profiles.find((item) => item.id === activeProfileId) || null;
      const response = await sendMessage({
        type: "MEPROMPT_OPTIMIZE",
        payload: {
          draft: safeDraft,
          prompt: safeDraft,
          answers: previousAnswers,
          language: forceEnglish.checked ? "en" : "same",
          uiLanguage: navigator.language.toLowerCase().startsWith("en") ? "en" : "fr",
          mode: mode.value,
          skillId: skill.value,
          licenseKey,
          plan: accountPlan,
          forceEnglish: forceEnglish.checked,
          targetAI: "sidepanel",
          userProfile: profile,
          pageContext: accountPlan === "pro" && pageContextCheckbox.checked ? capturedPageContext : null,
          webContext,
          density: accountPlan === "pro" ? density.value : "actionable",
          antiHallucination: anti.checked,
          devilsAdvocate: critic.checked,
          generateVariants: variants.checked,
          styleRules: accountPlan === "pro" && typeof stored.apStyleRules === "string" ? anonymize(stored.apStyleRules.slice(0, 1800)) : "",
          localOnly: offline.checked,
          optimizationId: crypto.randomUUID(),
        },
      });
      if (!response?.ok) throw new Error(response?.error || "Le générateur n’a pas renvoyé de résultat.");
      if (response.data?.status === "clarify") {
        renderGuidedQuestions(response.data);
        status.textContent = "Répondez aux questions utiles, puis générez à nouveau.";
        return;
      }
      if (response.data?.status !== "complete" || typeof response.data.prompt_final !== "string") throw new Error("Le générateur n’a pas renvoyé de prompt complet.");
      output.value = restorePrivateValues(response.data.prompt_final);
      if (currentWebResults.length) output.value += "\n\n[CONTEXTE WEB — À VÉRIFIER]\n" + currentWebResults.map((item) => `- ${item.title}: ${item.url}`).join("\n");
      if (response.data.plan) {
        accountPlan = response.data.plan === "pro" ? "pro" : "free";
        await storageSet({ apPlan: accountPlan, apLicenseKey: accountPlan === "pro" ? licenseKey : "" });
        await initialize();
      }
      const item = {
        id: crypto.randomUUID(),
        name: output.value.split(/\r?\n/).find((line) => line.trim())?.replace(/^\[[^\]]+\]\s*/, "").slice(0, 80) || "Prompt généré",
        prompt: output.value.slice(0, 30000),
        skillId: response.data.detectedSkill || skill.value,
        createdAt: new Date().toISOString(),
        site: "panneau latéral",
      };
      history = [item, ...history.filter((entry) => entry.prompt !== item.prompt)];
      if (accountPlan !== "pro") history = history.slice(0, 10);
      await storageSet({ apPromptHistory: history });
      renderLibrary();
      status.textContent = response.data.localFallback
        ? `Mode local utilisé. ${response.data.fallbackReason || "Le backend n’était pas disponible."}`
        : response.data.quota ? `Prompt enregistré. Il reste ${response.data.quota.remaining} optimisation(s) IA sur ${response.data.quota.limit} aujourd’hui.` : "Prompt enregistré dans le coffre-fort.";
    } catch (error) {
      status.textContent = error.message || "Impossible de créer le prompt.";
    } finally {
      generate.disabled = false;
    }
  }

  function renderGuidedQuestions(result) {
    guidedQuestions.replaceChildren();
    guidedQuestions.hidden = false;
    result.questions.forEach((question) => {
      const card = document.createElement("section");
      card.className = "ap-guided-card";
      card.dataset.questionId = String(question.id);
      card.append(Object.assign(document.createElement("strong"), { textContent: question.question }));
      card.append(Object.assign(document.createElement("small"), { textContent: question.impact }));
      const options = document.createElement("div");
      options.className = "ap-guided-options";
      question.options.forEach((option) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = option;
        button.dataset.label = option;
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", () => {
          options.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", "false"));
          button.setAttribute("aria-pressed", "true");
        });
        options.append(button);
      });
      card.append(options);
      const free = document.createElement("textarea");
      free.className = "ap-field";
      free.rows = 2;
      free.maxLength = 2000;
      free.placeholder = "Réponse libre facultative";
      card.append(free);
      guidedQuestions.append(card);
    });
    const continueButton = document.createElement("button");
    continueButton.type = "button";
    continueButton.className = "ap-primary";
    continueButton.textContent = "Générer avec les réponses";
    continueButton.addEventListener("click", () => {
      const answers = [...guidedQuestions.querySelectorAll(".ap-guided-card")].map((card) => {
        const selected = card.querySelector("button[aria-pressed='true']")?.dataset.label || "";
        const free = card.querySelector("textarea")?.value.trim() || "";
        return { id: Number(card.dataset.questionId), value: [selected, free].filter(Boolean).join(" — ") };
      }).filter((answer) => answer.value);
      if (!answers.length) {
        status.textContent = "Sélectionnez au moins une réponse ou saisissez une précision.";
        return;
      }
      performGenerate(answers);
    });
    guidedQuestions.append(continueButton);
  }

  generate.addEventListener("click", () => performGenerate());

  copy.addEventListener("click", async () => {
    if (!output.value.trim()) { status.textContent = "Aucun prompt à copier."; return; }
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = "Prompt copié dans le presse-papiers.";
    } catch (_error) {
      output.focus(); output.select();
      status.textContent = "Sélection effectuée; utilisez Ctrl+C pour copier.";
    }
  });

  insert.addEventListener("click", async () => {
    if (!output.value.trim()) { status.textContent = "Aucun prompt à insérer."; return; }
    try {
      const response = await sendMessage({ type: "MEPROMPT_INSERT_CURRENT_TAB", text: output.value });
      status.textContent = response?.ok ? "Prompt inséré dans la zone de saisie active. Il reste à le relire et l’envoyer." : (response?.error || "Zone non détectée. Copiez le prompt manuellement.");
    } catch (error) {
      status.textContent = error.message || "Insertion impossible; copiez le prompt manuellement.";
    }
  });

  function renderLibrary() {
    list.replaceChildren();
    const allEntries = [...new Map([...favorites, ...history].filter((item) => item?.prompt).map((item) => [item.prompt, item])).values()]
      .filter((item) => filter.value === "all" || (item.skillId || "auto") === filter.value)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    const entries = allEntries.slice(0, accountPlan === "pro" ? libraryDisplayLimit : 10);
    if (!entries.length) {
      const empty = document.createElement("div"); empty.className = "ap-library-empty"; empty.textContent = "Les prompts générés seront enregistrés automatiquement ici."; list.append(empty); return;
    }
    entries.forEach((item) => {
      const card = document.createElement("article"); card.className = "ap-library-card";
      const meta = document.createElement("small"); meta.textContent = `${skillLabels[item.skillId] || "Universel"} · ${new Date(item.createdAt || Date.now()).toLocaleDateString()}`;
      const title = document.createElement("strong"); title.textContent = item.name || "Prompt sauvegardé";
      const excerpt = document.createElement("p"); excerpt.textContent = item.prompt.slice(0, 220);
      const reuse = document.createElement("button"); reuse.className = "ap-secondary"; reuse.type = "button"; reuse.textContent = "Réutiliser dans l’aperçu";
      reuse.addEventListener("click", () => { output.value = item.prompt; status.textContent = "Prompt chargé depuis le coffre-fort."; output.focus(); });
      card.append(meta, title, excerpt, reuse); list.append(card);
    });
    if (accountPlan === "pro" && allEntries.length > entries.length) {
      const more = document.createElement("button"); more.className = "ap-secondary"; more.type = "button"; more.textContent = `Charger les 200 suivants (${allEntries.length - entries.length} restants)`;
      more.addEventListener("click", () => { libraryDisplayLimit += 200; renderLibrary(); }); list.append(more);
    }
  }

  function xmlEscape(value) {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  }

  mergeButton.addEventListener("click", async () => {
    const files = [...(mergeFiles.files || [])];
    if (!files.length) {
      mergeStatus.textContent = "Choisissez au moins un fichier texte ou code.";
      return;
    }
    if (files.length > 30) {
      mergeStatus.textContent = "La limite est de 30 fichiers.";
      return;
    }
    const allowed = /\.(txt|md|csv|json|xml|html?|css|jsx?|tsx?|py|java|go|rs|c|cpp|h|cs|php|sql|sh|ya?ml|toml|ini|log)$/i;
    if (files.some((file) => !allowed.test(file.name))) {
      mergeStatus.textContent = "Un fichier n’est pas dans un format texte/code pris en charge.";
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024) || files.reduce((sum, file) => sum + file.size, 0) > 20 * 1024 * 1024) {
      mergeStatus.textContent = "Limites : 5 Mo par fichier, 20 Mo au total.";
      return;
    }
    mergeButton.disabled = true;
    mergeStatus.textContent = "Lecture et découpage des fichiers…";
    try {
      const docs = await Promise.all(files.map(async (file) => {
        let text = (await file.text()).replace(/\u0000/g, "").replace(/\r\n?/g, "\n");
        if (/\.html?$/i.test(file.name)) {
          const parsed = new DOMParser().parseFromString(text, "text/html");
          parsed.querySelectorAll("script,style,noscript,svg,nav,footer,header").forEach((node) => node.remove());
          text = parsed.body?.innerText || parsed.body?.textContent || "";
        }
        return { name: file.name, text: text.replace(/\n{4,}/g, "\n\n\n").trim() };
      }));
      const fragments = [];
      docs.forEach((doc) => {
        const escaped = xmlEscape(doc.text);
        const tokens = escaped.match(/&(?:amp|lt|gt|quot);|[\s\S]/g) || [];
        const chunks = [];
        let current = "";
        tokens.forEach((token) => {
          current += token;
          if (current.length >= 15000 && (token === "\n" || current.length >= 15005)) {
            chunks.push(current);
            current = "";
          }
        });
        if (current) chunks.push(current);
        (chunks.length ? chunks : [""]).forEach((part, index) => {
          const partLabel = chunks.length > 1 ? ` partie="${index + 1}/${chunks.length}"` : "";
          fragments.push(`<document nom="${xmlEscape(doc.name)}"${partLabel}>\n${part}\n</document>`);
        });
      });
      const blocks = [];
      let current = [];
      let length = 22;
      fragments.forEach((fragment) => {
        if (current.length && length + fragment.length + 1 > 18000) {
          blocks.push("<documents>\n" + current.join("\n") + "\n</documents>");
          current = [];
          length = 22;
        }
        current.push(fragment);
        length += fragment.length + 1;
      });
      if (current.length) blocks.push("<documents>\n" + current.join("\n") + "\n</documents>");
      mergeChunks = blocks;
      mergeChunkSelect.replaceChildren();
      blocks.forEach((_block, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `Bloc ${index + 1}/${blocks.length}`;
        mergeChunkSelect.append(option);
      });
      mergeChunkRow.hidden = blocks.length <= 1;
      mergeChunkSelect.hidden = blocks.length <= 1;
      mergeResult.hidden = false;
      mergeActions.hidden = false;
      mergeResult.value = blocks[0] || "";
      mergeStatus.textContent = `${files.length} fichier(s) assemblé(s) en ${blocks.length} bloc(s).`;
    } catch (error) {
      mergeStatus.textContent = error?.message || "Impossible de préparer les fichiers.";
    } finally {
      mergeButton.disabled = false;
    }
  });
  mergeChunkSelect.addEventListener("change", () => {
    mergeResult.value = mergeChunks[Number(mergeChunkSelect.value)] || "";
  });
  document.getElementById("ap-copy-chunk").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(mergeResult.value);
      mergeStatus.textContent = "Bloc copié.";
    } catch (_error) {
      mergeResult.focus();
      mergeResult.select();
      mergeStatus.textContent = "Sélectionnez le bloc puis utilisez Ctrl+C.";
    }
  });
  document.getElementById("ap-insert-chunk").addEventListener("click", async () => {
    const response = await sendMessage({ type: "MEPROMPT_INSERT_CURRENT_TAB", text: mergeResult.value });
    mergeStatus.textContent = response?.ok ? "Bloc inséré dans l’onglet actif." : (response?.error || "Insertion impossible.");
  });

  document.getElementById("ap-export").addEventListener("click", async () => {
    const stored = await storageGet(["apPromptHistory", "apPromptFavorites"]);
    const combined = [...(stored.apPromptFavorites || []), ...(stored.apPromptHistory || [])];
    const prompts = [...new Map(combined.filter((item) => item?.prompt).map((item) => [item.prompt, item])).values()];
    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: "meprompt-library", version: 1, exportedAt: new Date().toISOString(), prompts }, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `meprompt-coffre-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url);
  });

  document.getElementById("ap-import-button").addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", async () => {
    const file = importFile.files?.[0]; if (!file) return;
    try {
      if (file.size > 4000000) throw new Error("Le fichier dépasse 4 Mo.");
      const data = JSON.parse(await file.text()); const items = Array.isArray(data) ? data : data?.prompts;
      if (!Array.isArray(items)) throw new Error("Fichier de coffre-fort invalide.");
      const seen = new Set(history.map((item) => item.prompt));
      const additions = items.slice(0, 1000).filter((item) => item && typeof item.prompt === "string" && item.prompt.trim() && item.prompt.length <= 30000 && !seen.has(item.prompt)).map((item) => ({
        id: crypto.randomUUID(), name: typeof item.name === "string" ? item.name.slice(0, 100) : "Prompt importé", prompt: item.prompt.trim(),
        skillId: skillLabels[item.skillId] ? item.skillId : "auto", createdAt: new Date().toISOString(), site: "importé",
      }));
      history = [...additions, ...history];
      if (accountPlan !== "pro") history = history.slice(0, 10);
      await storageSet({ apPromptHistory: history }); renderLibrary();
      status.textContent = `${additions.length} prompt(s) ajouté(s) au coffre-fort.`;
    } catch (error) { status.textContent = error.message || "Import impossible."; }
    finally { importFile.value = ""; }
  });

  initialize().catch(() => { status.textContent = "Impossible de lire le coffre-fort local."; });
})();
