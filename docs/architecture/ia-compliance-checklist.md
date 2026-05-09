# IA Compliance Checklist (Reference-Driven UI)

Purpose: Ensure external design references do not introduce non-spec IA entries.

## Authority
- Spec IA and route contract:
  - `docs/superpowers/specs/2026-05-08-nizigen-web-mvp-detailed-spec.md` Section 2

## Disallowed by default
- New top-level nav items not in spec
- Hidden side entries to undefined pages
- Social graph features (friend/public square) not in MVP scope
- Cross-module mixed discover feed entry

## Mapping Rule
- For each reference element:
  - Map to existing module/route, or
  - Drop with rationale

## Wave Gate (must check before/after each frontend wave)
- [ ] No new top-level entry introduced
- [ ] No new route outside contract introduced
- [ ] No hidden shortcut bypasses routing contract
- [ ] All visible actions map to existing module responsibilities
- [ ] Review notes attached (frontend-design + ui-ux-pro-max)
