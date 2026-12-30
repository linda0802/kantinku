# Implementation Plan — Backend Sistem Informasi Kantin
**Unit:** SDN Kebon Pedes 1 · Kabupaten Bogor
**Tech Stack:** Node.js (≥ 18) + Express.js + MySQL 8+ (`mysql2/promise`) — Tanpa ORM
**Status:** Phase 0–5 Disetujui & Dieksekusi

Ringkasan arsitektur mengikuti struktur modular `src/{config,middleware,repositories,services,controllers,routes,utils}` dengan pemisahan tegas antara HTTP controller, domain service, dan parameterized SQL repository.
