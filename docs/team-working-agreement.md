# Team Working Agreement

**Team:** LeetBattle
**Date:** October 20, 2026

---

## Meetings

- Scrum meetings are held three times a week. The third is the TA meeting, held on Fridays at 12:00 PM with Scott Davis.
- The time and date of the other two scrum meetings are decided each week, to give teammates flexibility.
- If no teammate has a preference, those two meetings are held on Monday and Wednesday from 6:00 to 8:00 PM.

## Communication

- Teammates communicate through the LeetBattle group chat.
- All communication with TAs about the project CCs every member of the team.

## Workflow

- Each feature or sprint task is developed on its own branch, named `task/US-XX-T-YY`, where `XX` is the user story number and `YY` is the task number.
- The first commit on the branch is the task's spec, by itself.
- When the feature on a branch is complete, its author opens a pull request.
- A pull request must meet the Definition of Done for sprint tasks before it is merged.

## Definition of Done: user stories

Also in [DoD-User-Stories.md](DoD-User-Stories.md).

- [ ] Code is written and peer-reviewed
- [ ] All acceptance criteria for the story are satisfied
- [ ] Unit and integration tests are written and passed
- [ ] No high-priority open defects remain
- [ ] Code is merged and deployed to the staging/test environment
- [ ] User or help documentation is updated
- [ ] Product Owner has formally reviewed and signed off

## Definition of Done: sprint tasks

Also in [DoD-Sprint-Tasks.md](DoD-Sprint-Tasks.md).

- [ ] Spec is committed and all acceptance criteria are met
- [ ] Code is checked into the repository
- [ ] Code passes linting
- [ ] Code passes copy-paste detection with up to 5% duplication
- [ ] Code runs and passes all test suites
- [ ] Any necessary documentation is updated/written
- [ ] Code has been peer-reviewed and is ready to merge

## Coding standards

The full rules are in [CodingStandards.md](CodingStandards.md).

- **Linting.** Every package uses three shared ESLint rule sets:
  - `eslint.configs.recommended`: ESLint's core checks for likely bugs.
  - `tseslint.configs.strict`: typescript-eslint's stricter correctness rules, such as banning non-null assertions and flagging dynamic `delete`. This set doesn't need type information.
  - `tseslint.configs.stylistic`: consistency rules for TypeScript, such as preferring `interface` and `T[]` array syntax.
- **Duplicate detection.** At most 5% duplicated code in each service and in the frontend.
- **Unit testing.** At least 80% test coverage in each service and in the frontend.

## Feedback and conflict

- Any uncertainty about an implementation is raised at the next scrum meeting or in the group chat.
- Any conflict with a sprint task (for example, a concern that a task may not bring the user any real value) is treated as a blocker and raised at the next scrum meeting.
- No one changes the content or features of a sprint task without the rest of the team's approval.
