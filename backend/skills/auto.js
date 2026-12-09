const graphiste = require("./graphiste");
const cineaste = require("./cineaste");
const developpeur = require("./developpeur");
const marketing = require("./marketing");
const stratege = require("./stratege");

const skills = [graphiste, cineaste, developpeur, marketing, stratege];

function detectSkill(text = "") {
  const normalized = String(text).toLocaleLowerCase("fr");
  const ranked = skills.map((skill) => ({
    skill,
    score: skill.keywords.reduce((score, keyword) => score + (normalized.includes(keyword.toLocaleLowerCase("fr")) ? Math.max(1, keyword.split(/\s+/).length) : 0), 0),
  })).sort((a, b) => b.score - a.score);

  if (!ranked[0] || ranked[0].score === 0 || ranked[0].score === ranked[1]?.score) {
    return { skill: null, confidence: 0, candidates: ranked.filter((item) => item.score > 0).map(({ skill, score }) => ({ id: skill.id, score })) };
  }
  return {
    skill: ranked[0].skill,
    confidence: ranked[0].score,
    candidates: ranked.filter((item) => item.score > 0).map(({ skill, score }) => ({ id: skill.id, score })),
  };
}

module.exports = {
  id: "auto",
  name: "Auto",
  icon: "✨",
  keywords: [],
  systemRules: "Détecte le domaine dominant. Si aucun domaine ne se démarque nettement, utilise une structure universelle et ne prétends pas avoir activé un métier spécialisé.",
  clarificationFocus: ["objectif", "public", "livrable", "contraintes"],
  skills,
  detectSkill,
};
