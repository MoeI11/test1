/* ==========================================================
 * js/core.js
 * Small helpers used everywhere: $, $$, esc, money, clamp, icon()
 * ========================================================== */

/* ==========================================================================
   Akelny — food delivery front-end (student project demo)
   --------------------------------------------------------------------------
   1. Helpers
   2. Seed data (restaurants, menus, deals, burger builder)
   3. Menu options, offers, promo codes, rewards
   4. State & storage
   5. Pricing
   6. Templates
   7. Pages (home, browse, restaurant, deals, rewards, checkout,
      tracking, orders, account, admin)
   8. Bag, item sheet, address sheet, dialogs
   9. Router + page transitions
  10. Events
  11. 3D (three.js): food models, thumbnails, stages, delivery map, wipe
  12. Boot
   ========================================================================== */
"use strict";

/* ---------- 1. Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const money = n => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const icon = (name, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAX_RATE = 0.08;
const POINTS_PER_DOLLAR = 10;

function hash(s){ let h = 2166136261; for (const c of String(s)){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function num(v){ return (v === "" || v == null || isNaN(Number(v))) ? null : Number(v); }
function initials(name){ return String(name).replace(/[^A-Za-z\s]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "A"; }
function uid(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/* ---------- 2. Seed data ---------- */
