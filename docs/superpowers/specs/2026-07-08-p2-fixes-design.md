# Frontend P2 Fixes Design

## Overview
This document specifies the design for addressing the remaining P2 frontend issues identified in the `FINAL-REVIEW-2026-07-08.md` report, employing enterprise UX best practices.

## 1. P2-02: TestPlanFormModal Performance & UX Optimization
**Problem**: The test cases list in `TestPlanFormModal.tsx` fetches `pageSize: 1000` test cases at once. Standard pagination is a UX anti-pattern here because users lose sight of what they checked on previous pages (cross-page selection blindness).
**Solution**: Split View: Selected Items Tags + Top-N Async Search Results.
- **Implementation**: 
  - Change `pageSize` in `useTestCases` from 1000 to 50.
  - **Selected Area (Top)**: Render a dedicated section showing the currently `selectedCaseIds` as dismissible chips/tags (using the `Badge` or standard chip styling). This guarantees selected items are always visible and removable.
  - **Search & Results Area (Bottom)**: A search input that drives the backend query. Below it, render up to 50 search results with checkboxes.
  - Checking an item in the search results adds it to the `selectedCaseIds` array and visually places it in the Top Selected Area. Unchecking removes it.
  - This completely solves the memory/render lag, avoids pagination blindness, and adheres to B-end UI standards.

## 2. P2-05: Registration Form Validation Standardization
**Problem**: `src/pages/auth/Register.tsx` uses manual state for fields (`email`, `password`, `agreed`) and manual sequential if-else logic for validation.
**Solution**: Refactor to `zod` + `react-hook-form`.
- **Implementation**:
  - Define a Zod schema `RegisterSchema` capturing email (email format), password (length >= 8), and agreed (boolean, must be true).
  - Use `useForm({ resolver: zodResolver(RegisterSchema) })` to manage state.
  - Remove manual `useState` for fields and errors.
  - Update inputs to register with `react-hook-form`.
  - Display error messages using the `errors` object from `formState`.

## 3. P2-06: Seamless Auth Expiration Redirect
**Problem**: When a token refresh fails, `src/api/request.ts` triggers a hard SPA reload via `window.location.href = '/auth/login'`, discarding application state and triggering a white-screen reload.
**Solution**: Global Event Bus for routing.
- **Implementation**:
  - In `request.ts`, when token refresh fails, replace `window.location.href` with: `window.dispatchEvent(new CustomEvent('auth:expired'))`.
  - In `src/App.tsx` or a top-level `AuthGuard` component that sits inside the React Router `<BrowserRouter>`, add a `useEffect` that listens for the `'auth:expired'` event.
  - When the event triggers, use the `useNavigate` hook from `react-router-dom` to `navigate('/auth/login', { replace: true })`, ensuring a smooth single-page transition.

## Validation & Scope
- All changes must pass TypeScript compilation (`npm run type-check`).
- No changes to existing REST endpoints or data structures.
- All modified files must be lint-free (`npx eslint src`).
