(() => {
  MePromptIcons.decorate(document);
  const api = typeof browser !== "undefined" ? browser : chrome;
  const captureButton = document.getElementById("ap-capture-page");
  const clearButton = document.getElementById("ap-clear-context");
  const summary = document.getElementById("ap-context-summary");
  const status = document.getElementById("ap-popup-status");
  const privacyToggle = document.getElementById("ap-privacy-enabled");
  const privateTerms = document.getElementById("ap-sensitive-terms");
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
  const mergeChunks = [];
  const licenseInput = document.getElementById("ap-license-key");
  const activateProButton = document.getElementById("ap-activate-pro");
  const planLabel = document.getElementById("ap-plan-label");
  const planStatus = document.getElementById("ap-plan-status");
  let accountPlan = "free";

  function sendRuntimeMessage(message) {
    if (typeof browser !== "undefined") return browser.runtime.sendMessage(message);
    return new Promise((resolve, reject) => api.runtime.sendMessage(message, (response) => {
      const error = api.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(response);
    }));
  }

  async function applyPlanSettings(plan, key) {
    accountPlan = plan === "pro" ? "pro" : "free";
    licenseInput.value = key || "";
    planLabel.textContent = accountPlan === "pro" ? "MePrompt Pro" : "MePrompt Gratuit";
    planStatus.textContent = accountPlan === "pro" ? "Tous les Skills, outils Pro et quotas IA illimités." : "10 optimisations IA sur 24 h · Mode Auto · 1 profil";
    document.querySelectorAll("[data-pro-feature]").forEach((section) => { section.hidden = accountPlan !== "pro"; });
    captureButton.disabled = accountPlan !== "pro";
    clearButton.disabled = accountPlan !== "pro";
    if (accountPlan !== "pro") mergeStatus.textContent = "Le fusionneur de fichiers est réservé à MePrompt Pro.";
  }

  async function loadPlanSettings() {
    const stored = await api.storage.local.get(["apPlan", "apLicenseKey"]);
    await applyPlanSettings(stored.apPlan, stored.apLicenseKey);
    if (stored.apLicenseKey) {
      try {
        const response = await sendRuntimeMessage({ type: "MEPROMPT_CHECK_PLAN", licenseKey: stored.apLicenseKey });
        if (response?.ok) {
          await api.storage.local.set({ apPlan: response.data.plan, apLicenseKey: response.data.plan === "pro" ? stored.apLicenseKey : "" });
          await applyPlanSettings(response.data.plan, response.data.plan === "pro" ? stored.apLicenseKey : "");
        }
      } catch (_error) {
        planStatus.textContent = "Serveur de licence temporairement indisponible; statut local conservé.";
      }
    }
  }

  activateProButton.addEventListener("click", async () => {
    activateProButton.disabled = true;
    planStatus.textContent = "Vérification de la licence…";
    try {
      const key = licenseInput.value.trim();
      const response = await sendRuntimeMessage({ type: "MEPROMPT_CHECK_PLAN", licenseKey: key });
      if (!response?.ok) throw new Error(response?.error || "Vérification impossible.");
      accountPlan = response.data.plan === "pro" ? "pro" : "free";
      await api.storage.local.set({ apPlan: accountPlan, apLicenseKey: accountPlan === "pro" ? key : "" });
      await applyPlanSettings(accountPlan, accountPlan === "pro" ? key : "");
      if (accountPlan !== "pro") planStatus.textContent = "Clé non reconnue. MePrompt reste sur l’offre Gratuite.";
    } catch (error) {
      planStatus.textContent = error.message || "Impossible de vérifier la licence.";
    } finally { activateProButton.disabled = false; }
  });

  async function loadPrivacySettings() {
    const stored = await api.storage.local.get(["apPrivacyShieldEnabled", "apSensitiveTerms"]);
    privacyToggle.checked = stored.apPrivacyShieldEnabled !== false;
    privateTerms.value = Array.isArray(stored.apSensitiveTerms) ? stored.apSensitiveTerms.join("\n") : "";
  }

  async function refresh() {
    const stored = await api.storage.local.get("apCapturedPageContext");
    const context = stored.apCapturedPageContext;
    if (context?.text) {
      summary.hidden = false;
      summary.textContent = `Enregistré : ${context.title || context.url} · ${context.text.length.toLocaleString()} caractères`;
      clearButton.hidden = false;
    } else {
      summary.hidden = true;
      clearButton.hidden = true;
    }
  }

  document.getElementById("ap-save-privacy").addEventListener("click", async () => {
    const terms = [...new Set(privateTerms.value.split(/\r?\n/).map((term) => term.trim()).filter((term) => term.length >= 2))].slice(0, 100);
    await api.storage.local.set({ apPrivacyShieldEnabled: privacyToggle.checked, apSensitiveTerms: terms });
    privacyStatus.textContent = "Réglages enregistrés. " + (privacyToggle.checked ? "Le bouclier est actif. " : "Le bouclier est désactivé. ") + terms.length + " terme(s) privé(s) configuré(s).";
  });

  document.getElementById("ap-save-style").addEventListener("click", async () => {
    const samples = styleSamples.map((field) => field.value.trim()).filter(Boolean);
    if (samples.length < 2 || samples.some((sample) => sample.length < 80)) {
      styleStatus.textContent = "Ajoutez au moins deux textes représentatifs d’au moins 80 caractères chacun.";
      return;
    }
    const rules = analyzeWritingStyle(samples);
    await api.storage.local.set({ apStyleRules: rules });
    styleStatus.textContent = `Empreinte enregistrée (${samples.length} exemples analysés localement). Les textes sources n’ont pas été conservés.`;
  });

  function analyzeWritingStyle(samples) {
    const text = samples.join("\n\n");
    const sentences = text.split(/[.!?…]+\s*/).map((part) => part.trim()).filter(Boolean);
    const avgSentenceWords = sentences.reduce((sum, sentence) => sum + sentence.split(/\s+/).filter(Boolean).length, 0) / Math.max(1, sentences.length);
    const paragraphs = text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
    const avgParagraphSentences = sentences.length / Math.max(1, paragraphs.length);
    const lower = text.toLocaleLowerCase("fr");
    const formal = (lower.match(/\b(vous|veuillez|cordialement|je vous remercie|madame|monsieur)\b/g) || []).length;
    const casual = (lower.match(/\b(tu|toi|ton|ta|tes|salut|coucou|merci)\b/g) || []).length;
    const firstPerson = (lower.match(/\b(je|j'|j’|nous|mon|ma|mes|notre|nos)\b/g) || []).length;
    const exclamations = (text.match(/!/g) || []).length;
    const questions = (text.match(/\?/g) || []).length;
    const bullets = (text.match(/^\s*(?:[-*•]|\d+[.)])\s/gm) || []).length;
    const sentenceStyle = avgSentenceWords < 14 ? "phrases plutôt courtes et directes" : avgSentenceWords > 24 ? "phrases développées, avec des transitions naturelles" : "phrases de longueur moyenne, au rythme varié";
    const paragraphStyle = avgParagraphSentences < 2 ? "paragraphes courts et aérés" : avgParagraphSentences > 4 ? "paragraphes développés" : "paragraphes de taille moyenne";
    const register = formal > casual * 1.4 ? "registre plutôt formel et vouvoiement" : casual > formal * 1.4 ? "registre plutôt simple et conversationnel" : "registre professionnel naturel, sans familiarité excessive";
    const voice = firstPerson > 3 ? "garder une voix personnelle à la première personne lorsque le contexte s’y prête" : "rester centré sur le sujet, sans ajouter de voix personnelle artificielle";
    const emphasis = exclamations + questions > Math.max(2, sentences.length * 0.18) ? "reprendre avec mesure les questions ou exclamations" : "utiliser peu d’exclamations et garder une ponctuation sobre";
    const lists = bullets > Math.max(2, paragraphs.length) ? "les listes sont naturelles pour ce style, sans en abuser" : "privilégier des paragraphes fluides et réserver les listes aux éléments qui se comparent";
    return `Style rédactionnel observé : ${sentenceStyle}; ${paragraphStyle}; ${register}; ${voice}; ${emphasis}; ${lists}. Imite le rythme et le niveau de formalité, pas le contenu ni les détails privés des exemples. Évite les formules passe-partout et les conclusions répétitives.`.slice(0, 1800);
  }

  api.storage.local.get("apStyleRules").then((stored) => {
    if (typeof stored.apStyleRules === "string" && stored.apStyleRules) styleStatus.textContent = "Une empreinte de style est enregistrée et peut être appliquée lors de l’optimisation.";
  });

  function xmlEscape(value) {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  }

  function cleanFileText(text, filename) {
    let value = text.replace(/\u0000/g, "").replace(/\r\n?/g, "\n");
    if (/\.html?$/i.test(filename)) {
      const document = new DOMParser().parseFromString(value, "text/html");
      document.querySelectorAll("script, style, noscript, svg, nav, footer, header").forEach((node) => node.remove());
      value = document.body?.innerText || document.body?.textContent || "";
      value = value.replace(/[ \t]+/g, " ").replace(/\n[ \t]+/g, "\n");
    }
    return value.split("\n").map((line) => line.replace(/[ \t]+$/g, "")).join("\n").replace(/\n{4,}/g, "\n\n\n").trim();
  }

  function splitAtLineBoundaries(text, limit) {
    const escaped = xmlEscape(text);
    const tokens = escaped.match(/&(?:amp|lt|gt|quot);|[\s\S]/g) || [];
    const chunks = [];
    let current = "";
    for (const token of tokens) {
      current += token;
      if (current.length >= limit && (token === "\n" || current.length >= limit + 5)) {
        chunks.push(current);
        current = "";
      }
    }
    if (current) chunks.push(current);
    return chunks.length ? chunks : [""];
  }

  function renderMergeChunks(chunks) {
    mergeChunks.splice(0, mergeChunks.length, ...chunks);
    mergeChunkSelect.replaceChildren();
    chunks.forEach((_chunk, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = "Bloc " + (index + 1) + "/" + chunks.length;
      mergeChunkSelect.append(option);
    });
    mergeChunkRow.hidden = chunks.length <= 1;
    mergeChunkSelect.hidden = chunks.length <= 1;
    mergeResult.hidden = false;
    mergeActions.hidden = false;
    mergeResult.value = chunks[0] || "";
  }

  mergeChunkSelect.addEventListener("change", () => {
    mergeResult.value = mergeChunks[Number(mergeChunkSelect.value)] || "";
  });

  mergeButton.addEventListener("click", async () => {
    const files = [...(mergeFiles.files || [])];
    if (!files.length) {
      mergeStatus.textContent = "Choisissez au moins un fichier texte ou code.";
      return;
    }
    if (files.length > 30) {
      mergeStatus.textContent = "La limite est de 30 fichiers à la fois.";
      return;
    }
    const allowed = /\.(txt|md|csv|json|xml|html?|css|jsx?|tsx?|py|java|go|rs|c|cpp|h|cs|php|sql|sh|ya?ml|toml|ini|log)$/i;
    if (files.some((file) => !allowed.test(file.name))) {
      mergeStatus.textContent = "Un ou plusieurs fichiers ne sont pas dans un format texte/code pris en charge.";
      return;
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024) || files.reduce((sum, file) => sum + file.size, 0) > 20 * 1024 * 1024) {
      mergeStatus.textContent = "Limites : 5 Mo par fichier et 20 Mo au total.";
      return;
    }
    mergeButton.disabled = true;
    mergeStatus.textContent = "Lecture, nettoyage et découpage des fichiers…";
    try {
      const docs = await Promise.all(files.map(async (file) => ({ filename: file.name, text: cleanFileText(await file.text(), file.name) })));
      const fragments = [];
      docs.forEach((doc) => {
        const parts = splitAtLineBoundaries(doc.text, 15000);
        parts.forEach((part, index) => {
          const safeName = xmlEscape(doc.filename);
          const partLabel = parts.length > 1 ? " partie=\"" + (index + 1) + "/" + parts.length + "\"" : "";
          fragments.push("<document nom=\"" + safeName + "\"" + partLabel + ">\n" + part + "\n</document>");
        });
      });
      const blocks = [];
      let current = [];
      let currentLength = 22;
      for (const fragment of fragments) {
        if (current.length && currentLength + fragment.length + 1 > 18000) {
          blocks.push("<documents>\n" + current.join("\n") + "\n</documents>");
          current = [];
          currentLength = 22;
        }
        current.push(fragment);
        currentLength += fragment.length + 1;
      }
      if (current.length) blocks.push("<documents>\n" + current.join("\n") + "\n</documents>");
      if (blocks.length > 100) throw new Error("Le résultat dépasserait 100 blocs. Réduisez le nombre de fichiers ou divisez le document avant de recommencer.");
      renderMergeChunks(blocks);
      mergeStatus.textContent = files.length + " fichier(s) assemblé(s) en " + blocks.length + " bloc(s) XML. Vérifiez le contenu avant de l’envoyer.";
    } catch (error) {
      mergeStatus.textContent = error?.message || "Impossible de lire ces fichiers.";
    } finally {
      mergeButton.disabled = false;
    }
  });

  document.getElementById("ap-copy-chunk").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(mergeResult.value);
      mergeStatus.textContent = "Bloc copié dans le presse-papiers.";
    } catch (_error) {
      mergeResult.focus();
      mergeResult.select();
      mergeStatus.textContent = "Sélectionnez le bloc puis copiez-le avec Ctrl+C.";
    }
  });

  document.getElementById("ap-insert-chunk").addEventListener("click", async () => {
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("Onglet actif introuvable.");
      const [result] = await api.scripting.executeScript({
        target: { tabId: tab.id },
        args: [mergeResult.value],
        func: (text) => {
          const roots = [document];
          const candidates = [];
          while (roots.length) {
            const root = roots.pop();
            candidates.push(...root.querySelectorAll("textarea, [contenteditable='true'], [role='textbox']"));
            root.querySelectorAll("*").forEach((node) => { if (node.shadowRoot) roots.push(node.shadowRoot); });
          }
          const editor = candidates.filter((node) => {
            const rect = node.getBoundingClientRect();
            return rect.width > 140 && rect.height > 20 && getComputedStyle(node).visibility !== "hidden" && !node.disabled;
          }).sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height)[0];
          if (!editor) return false;
          editor.focus();
          if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
            const prototype = editor instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(prototype, "value").set.call(editor, text);
          } else {
            editor.replaceChildren(document.createTextNode(text));
          }
          editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
          return true;
        },
      });
      mergeStatus.textContent = result?.result ? "Bloc inséré. Relisez-le puis envoyez-le depuis le site IA." : "Aucune zone de saisie compatible détectée. Copiez le bloc manuellement.";
    } catch (error) {
      mergeStatus.textContent = error?.message || "Impossible d’insérer le bloc dans cet onglet.";
    }
  });

  captureButton.addEventListener("click", async () => {
    status.textContent = "Lecture de la page…";
    captureButton.disabled = true;
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error("Onglet actif introuvable.");
      const [capture] = await api.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const transcript = document.querySelector("ytd-transcript-renderer #segments-container, ytd-transcript-renderer");
          let text;
          if (transcript?.innerText?.trim()) {
            text = transcript.innerText;
          } else {
            const clone = document.body.cloneNode(true);
            clone.querySelectorAll("script, style, noscript, nav, header, footer, aside, button, input, textarea, select, [aria-hidden='true'], [role='navigation']").forEach((node) => node.remove());
            text = clone.innerText || clone.textContent || "";
          }
          text = text.replace(/\n[ \t]+/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
          return { title: document.title || "Page capturée", url: location.href, text: text.slice(0, 20000) };
        },
      });
      if (!capture?.result?.text) throw new Error("Aucun texte lisible n’a été trouvé sur cette page.");
      await api.storage.local.set({ apCapturedPageContext: { ...capture.result, capturedAt: new Date().toISOString() } });
      status.textContent = "Contexte capturé. Il sera proposé dans MePrompt.";
      await refresh();
    } catch (error) {
      status.textContent = error?.message || "Impossible de capturer cette page.";
    } finally {
      captureButton.disabled = false;
    }
  });

  clearButton.addEventListener("click", async () => {
    await api.storage.local.remove("apCapturedPageContext");
    status.textContent = "Contexte effacé.";
    await refresh();
  });

  Promise.all([refresh(), loadPrivacySettings(), loadPlanSettings()]).catch(() => { status.textContent = "Impossible de lire le stockage local."; });
})();
