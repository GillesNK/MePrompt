# Plateformes web prises en charge

MePrompt injecte son bouton sur les 51 produits web de cette liste. Le champ est détecté à partir des sélecteurs connus et, en secours, des champs de saisie visibles dont le libellé ressemble à une invite de génération. Les interfaces changent souvent : certaines plateformes peuvent nécessiter un ajustement de sélecteur après une mise à jour de leur site.

La sélection suit la liste des 50 produits web d'IA grand public publiée par a16z. Leur classement web est fondé sur les visites mensuelles uniques de Similarweb en janvier 2026. L'ordre ci-dessous suit l'annuaire de l'article, pas leur rang de trafic. La liste mélange plusieurs usages et n'est pas un classement universel de qualité.

Depuis l'icône MePrompt de la barre du navigateur, « Capturer la page comme contexte » enregistre localement jusqu'à 20 000 caractères de texte lisible depuis l'onglet actif. À la prochaine optimisation, l'utilisateur peut décocher ce contexte avant de l'envoyer au backend. Les pages qui bloquent l'injection de scripts ou qui ne contiennent pas de texte lisible ne peuvent pas être capturées. Les boutons « Ajuster la réponse » et « Passer à l'étape suivante » s'affichent près de la dernière réponse détectée sur les interfaces compatibles.

Les outils ajoutés sont disponibles depuis le bouton flottant ou l'icône de l'extension : le « Sommaire » navigue entre les messages reconnus et garde les épingles localement par URL de discussion; « Résumer & Relancer proprement » envoie au backend un extrait limité à 65 000 caractères, anonymisé localement si le bouclier est actif, puis propose d'insérer un brief de dix points dans un nouveau fil. Le résumé conserve les éléments essentiels repérés et ne peut pas garantir la reproduction de chaque détail d'un long historique.

Le bouclier Pro masque localement les clés API, emails, numéros de téléphone détectés et les termes privés configurés dans la popup avant les appels à l'IA cible ou au backend MePrompt. Les valeurs sont conservées en mémoire dans l'onglet pour restaurer les réponses tant que celui-ci reste ouvert; elles ne sont pas sauvegardées par ce mécanisme. L'heuristique ne détecte pas tous les secrets ou noms : vérifiez le texte envoyé.

La popup fusionne jusqu'à 30 fichiers texte/code (5 Mo chacun, 20 Mo au total) en balises XML, puis propose jusqu'à 100 blocs séparés d'environ 18 000 caractères. Les fichiers PDF et Word ne sont pas lus.

Sous chaque réponse reconnue, MePrompt propose la copie HTML/plain-text pour Word ou Docs, une vue imprimable à enregistrer en PDF, l'export des tableaux en CSV, et l'ajout de la réponse ou d'un extrait sélectionné au panier. Le transfert ouvre ChatGPT, Claude ou Gemini dans un nouvel onglet et insère le prompt sans l'envoyer. L'option de recherche ouvre un onglet Google en arrière-plan, extrait au plus trois résultats lorsque la page le permet, puis ajoute titres, liens et extraits au contexte du prompt. Elle nécessite l'accès hôte `www.google.com`; les sources doivent être vérifiées par l'utilisateur.

La densité choisie est conservée localement et ajoutée au prompt final comme consigne de longueur et de style. Le panier conserve jusqu'à dix extraits dans `storage.local` et les envoie au backend uniquement lorsque l'utilisateur lance la synthèse.

La modale inclut un mode Anti-Hallucination (coché par défaut), un mode Avocat du Diable et une option de trois variantes comparées. Le bouton « Avocat du Diable » sous une réponse lance aussi une critique de cette réponse et de la dernière demande utilisateur. Dans la popup, deux ou trois textes d'exemple permettent de calculer une empreinte de style par heuristiques locales; seuls les critères résumés sont conservés puis envoyés lorsqu'ils sont activés dans la modale. Les garde-fous et l'analyse de style orientent la génération sans garantir l'exactitude des réponses de l'IA cible ni reproduire parfaitement une voix personnelle.

Le coffre-fort enregistre automatiquement les prompts générés, les classe par Skill, et permet de réutiliser ou supprimer les éléments. L'offre Gratuite conserve dix prompts; l'offre Pro permet l'export et l'import JSON ainsi qu'un historique étendu. Les données restent dans le stockage local de l'extension tant que l'utilisateur ne les exporte pas. Le mode Hors-ligne / Éco construit un prompt structuré en JavaScript sans appel au serveur; si le backend ne répond pas ou renvoie une erreur, cette structure locale prend automatiquement le relais. Ce mode ne pose pas les questions pédagogiques du modèle distant et son résumé de conversation utilise une sélection heuristique de lignes.

## Offres Gratuit et Pro

L'offre Gratuite a un quota serveur de dix optimisations sur une fenêtre glissante de 24 heures par adresse IP, le mode Auto, deux questions pédagogiques au maximum, un profil métier et dix prompts conservés. Elle comprend le mode Anti-Hallucination et les fonctions locales de sauvegarde de brouillon et de panneau latéral. Le mode local reste disponible sans quota serveur, mais n'effectue pas d'appel IA et produit uniquement une structure heuristique.

MePrompt Pro débloque les Skills, jusqu'à quatre questions, les modificateurs, le contexte de page et la recherche web, les profils et le coffre-fort étendus, ainsi que les fonctions Pro visibles dans l'extension. La licence est actuellement vérifiée par clé manuelle côté backend; aucun système de paiement ni d'abonnement automatisé n'est inclus. Pour créer une clé, générer une valeur aléatoire privée, calculer son empreinte SHA-256 avec la commande indiquée dans `backend/.env.example`, ajouter l'empreinte à `MEPROMPT_PRO_LICENSE_HASHES`, puis redémarrer le backend. Ne distribuer que la clé originale à la personne concernée et garder l'empreinte dans l'environnement serveur.

Les fournisseurs prioritaires Pro se configurent avec `LLM_PRO_PROVIDERS`; ceux qui n'ont pas de clé configurée sont ignorés. Cela permet de placer les fournisseurs les plus rapides en tête, sans garantie de priorité réseau auprès de leur opérateur.

Le bouton de la barre d'outils ouvre un panneau latéral MePrompt dans Chrome; un composeur manuel, un bouton de copie et le coffre-fort restent disponibles même si le site IA change ses sélecteurs. Firefox déclare une barre latérale avec le même écran et garde sa popup d'action en repli. L'injection dans les sites reste dépendante des autorisations du navigateur et de la détection des zones de saisie.

| # | Plateforme | Type principal | Site |
|---:|---|---|---|
| 1 | Adot AI | Assistant / agent | https://adot.ai |
| 2 | Candy AI | Assistant conversationnel | https://candy.ai |
| 3 | Canva | Création graphique et vidéo | https://canva.com |
| 4 | CapCut | Montage et génération vidéo | https://capcut.com |
| 5 | Character.ai | Personnages conversationnels | https://character.ai |
| 6 | ChatGPT | Assistant généraliste, image et vidéo | https://chatgpt.com |
| 7 | Civitai | Modèles et création d'images | https://civitai.com |
| 8 | Claude | Assistant généraliste et code | https://claude.ai |
| 9 | CrushOn | Personnages conversationnels | https://crushon.ai |
| 10 | Cursor | Assistant de programmation | https://cursor.com |
| 11 | Cutout | Image et vidéo | https://cutout.pro |
| 12 | DeepSeek | Assistant généraliste | https://deepseek.com |
| 13 | Doubao | Assistant généraliste et création | https://doubao.com |
| 14 | ElevenLabs | Voix et audio | https://elevenlabs.io |
| 15 | Freepik | Images, design et vidéo | https://freepik.com |
| 16 | Gamma | Présentations et documents | https://gamma.app |
| 17 | Gemini | Assistant généraliste, image et vidéo | https://gemini.google.com |
| 18 | Google AI Studio | Modèles et prototypage IA | https://aistudio.google.com |
| 19 | Google Labs | Expériences créatives IA | https://labs.google |
| 20 | Genspark | Recherche et agents | https://genspark.ai |
| 21 | GigaChat | Assistant généraliste | https://giga.chat |
| 22 | Grammarly | Rédaction et correction | https://grammarly.com |
| 23 | Grok | Assistant généraliste et image | https://grok.com |
| 24 | Higgsfield | Génération vidéo et image | https://higgsfield.ai |
| 25 | Hugging Face | Modèles, démos et chat | https://huggingface.co |
| 26 | Janitor AI | Personnages conversationnels | https://janitorai.com |
| 27 | Kimi | Assistant généraliste | https://kimi.com |
| 28 | Kling AI | Génération vidéo et image | https://klingai.com |
| 29 | Arena | Comparaison de modèles conversationnels | https://lmarena.ai |
| 30 | Lovable | Création d'applications | https://lovable.dev |
| 31 | Manus | Agent généraliste | https://manus.im |
| 32 | Meta AI | Assistant, image et vidéo | https://meta.ai |
| 33 | Midjourney | Génération d'images | https://midjourney.com |
| 34 | NotebookLM | Recherche et synthèse de documents | https://notebooklm.google.com |
| 35 | Notion | Notes, documents et productivité | https://notion.so |
| 36 | Ourdream.ai | Création d'images et personnages | https://ourdream.ai |
| 37 | Perplexity | Recherche et réponses sourcées | https://perplexity.ai |
| 38 | Photoroom | Retouche et création d'images | https://photoroom.com |
| 39 | Pixelcut | Retouche et création d'images | https://pixelcut.ai |
| 40 | Poe | Accès à plusieurs assistants | https://poe.com |
| 41 | Polybuzz | Personnages conversationnels | https://polybuzz.ai |
| 42 | Quark | Recherche et assistant IA | https://quark.cn |
| 43 | QuillBot | Rédaction et reformulation | https://quillbot.com |
| 44 | Qwen | Assistant généraliste et multimodal | https://qwen.ai |
| 45 | Remove.bg | Suppression et retouche d'arrière-plan | https://remove.bg |
| 46 | SeaArt | Génération d'images et vidéo | https://seaart.ai |
| 47 | SpicyChat | Personnages conversationnels | https://spicychat.ai |
| 48 | Suno | Génération musicale | https://suno.com |
| 49 | TurboScribe | Transcription audio | https://turboscribe.ai |
| 50 | VEED | Montage, sous-titres et vidéo IA | https://veed.io |
| 51 | Google AI Mode (Chrome) | Recherche conversationnelle Gemini | https://www.google.com/ai |
