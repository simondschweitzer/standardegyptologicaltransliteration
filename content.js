"use strict";

/*
 * Standard Egyptological Transliteration
 * Replaces nonstandard transliteration characters
 * - in text nodes (including Shadow DOM),
 * - in the “title” and “alt” attributes,
 * - in the page title (<title> in the head),
 * - in all frames (iframes).
 */

const REPLACEMENTS = new Map([
  ["ꞽ", "j"], ["ı͗", "j"], ["i͗", "j"], ["i҆", "j"], ["ỉ", "j"], ["ï", "j"],
  ["Ꞽ", "J"], ["I͗", "J"], ["I҆", "J"], ["Ỉ", "J"],
  ["ʿ", "ꜥ"], ["ˁ", "Ꜥ"],
  ["ȝ", "ꜣ"], ["Ȝ", "Ꜣ"],
  ["ḳ", "q"], ["Ḳ", "Q"],
  ["ś", "s"], ["Ś", "S"],
  ["ṭ", "d"], ["Ṭ", "D"],
  ["č", "ṯ"], ["Č", "Ṯ"],
  ["č̣", "ḏ"], ["Č̣", "Ḏ"],
  ["ṱ", "t"], ["Ṱ", "T"],
  ["〈", "〈"], ["〉", "〉"]
]);

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "NOSCRIPT"]);
const REPLACEMENT_ATTRIBUTES = ["title", "alt"];

const SORTED_KEYS = [...REPLACEMENTS.keys()].sort((a, b) => b.length - a.length);
const PATTERN = new RegExp(
  SORTED_KEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
  "g"
);

function replaceInText(text) {
  if (!text || typeof text !== "string") return text;

  const normalized = text.normalize("NFC");
  return normalized.replace(PATTERN, match => REPLACEMENTS.get(match));
}

function processNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const newText = replaceInText(node.nodeValue);
    if (newText !== node.nodeValue) {
      node.nodeValue = newText;
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (SKIP_TAGS.has(node.tagName)) return;

  for (const attrName of REPLACEMENT_ATTRIBUTES) {
    if (node.hasAttribute(attrName)) {
      const old = node.getAttribute(attrName);
      const updated = replaceInText(old);
      if (updated !== old) {
        node.setAttribute(attrName, updated);
      }
    }
  }

  for (const child of node.childNodes) {
    processNode(child);
  }

  if (node.shadowRoot) {
    processNode(node.shadowRoot);
  }
}

function updateDocumentTitle() {
  const old = document.title;
  const updated = replaceInText(old);
  if (updated !== old) {
    document.title = updated;
  }
}

function init() {
  if (!document.body) {
    setTimeout(init, 200);
    return;
  }

  processNode(document.body);
  updateDocumentTitle();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        processNode(node);
      }
      if (mutation.type === "attributes" &&
          REPLACEMENT_ATTRIBUTES.includes(mutation.attributeName)) {
        processNode(mutation.target);
      }
      if (mutation.type === "childList" &&
          mutation.target.nodeName === "TITLE") {
        updateDocumentTitle();
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: REPLACEMENT_ATTRIBUTES
  });

  const headObserver = new MutationObserver(updateDocumentTitle);
  if (document.head) {
    headObserver.observe(document.head, { childList: true, subtree: true });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}