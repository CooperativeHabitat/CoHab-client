---
name: cohab-frontend
description: Update the CoHab Vue client to match the Spring family API, including Google popup login, rotating CoHab sessions, family membership, roles and tasks.
---

Use the CoHab Spring backend branch that the frontend change targets. Check the controllers, request and response DTOs, `SecurityConfiguration`, and relevant integration tests for the active contract. The backend checkout is often under `~/IdeaProjects/CoHab` and is published as `CooperativeHabitat/CoHab-family`.

- `src/services/api.ts` owns the `/api/v1/` base URL and authenticated HTTP requests. `authService.ts` sends login, registration and Google code exchange without a bearer token. Google Identity Services returns a popup code, which the client sends with `X-Requested-With: XMLHttpRequest`. The client ID is public and the Google client secret belongs in the backend.
- Store and rotate the complete CoHab token pair through `src/services/session.ts`. Refresh calls use the refresh token in JSON. Concurrent requests share a refresh. Send the user to login when the session is rejected. The backend owns global role checks, and authenticated frontend routes use the session guard.
- `src/stores/familyStore.ts` tracks family membership and family-scoped permissions. A membership ID differs from the member account ID. Use the membership ID for task assignees and role assignments. Use the member account ID to compare against `family.createdBy`. Deleting a family is an owner action, and leaving it is a member action.
- The active task list uses `GET task/{familyId}/active` and renders server order. Reload it after mutations. Checked tasks use `GET task/{familyId}?checked=true`. Task responses currently expose deadlines as dates, so preserve the stored deadline by omitting it from edits unless the user enters a replacement date and time.
- Run `npm test` for the HTTP session scenarios and `npm run build` for the TypeScript and production build checks. Use the OAuth setup in the repository README to verify popup sign-in against Google.
