# Frontend

Next.js App Router, React 19, Tailwind 3, TypeScript strict. Specs and the constitution live in `../inventory-management-context`.

- `npm test`, `npm run type-check`, `npm run lint`, `npm run build`; `npm run dev` for local work.
- Use the shared components in `components/common` before writing new ones. Theme rules: `THEME.md`.
- Backend calls go through `lib/api-client.ts` and `lib/api/`.
