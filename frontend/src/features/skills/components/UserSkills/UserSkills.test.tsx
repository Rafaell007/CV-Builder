import { describe, expect, it } from "vitest";
import {
  act,
  renderWithProviders,
  screen,
  waitFor,
  within,
  type RenderWithProvidersOptions,
} from "@/shared/testing";
import {
  addUserSkillMock,
  addUserSkillNetworkErrorMock,
  addUserSkillRefusedMock,
  removeUserSkillsMock,
  removeUserSkillsRefusedMock,
  sampleSkillOptions,
  sampleUserSkills,
  skillOptionsMock,
  skillOptionsNetworkErrorMock,
  updateUserSkillMock,
  updateUserSkillRefusedMock,
  USER_ID,
  userSkill,
  userSkillsMock,
  userSkillsNetworkErrorMock,
} from "../../userSkills.mocks";
import { UserSkills } from "./UserSkills";

type Mocks = NonNullable<RenderWithProvidersOptions["mocks"]>;

function setup(mocks: Mocks = [userSkillsMock()], canEdit = true, locale?: "pl") {
  return renderWithProviders(<UserSkills userId={USER_ID} canEdit={canEdit} />, {
    mocks,
    ...(locale && { locale }),
  });
}

type User = ReturnType<typeof setup>["user"];
type Dialog = ReturnType<typeof within>;

const skillsLoaded = () => screen.findByRole("region", { name: "Programming languages" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("UserSkills", () => {
  describe("loading the skills", () => {
    it("shows the loading state and keeps the actions disabled until the skills arrive", async () => {
      setup();

      expect(screen.getByRole("status", { name: "Loading skills" })).toBeInTheDocument();
      expect(button("ADD SKILL")).toBeDisabled();
      expect(button("REMOVE SKILLS")).toBeDisabled();
      await skillsLoaded();
      expect(button("ADD SKILL")).toBeEnabled();
      expect(button("REMOVE SKILLS")).toBeEnabled();
    });

    it("shows the skills grouped by category, in the order of the backend", async () => {
      setup();

      await skillsLoaded();
      const headings = screen.getAllByRole("heading", { level: 2 }).map((item) => item.textContent);
      expect(headings).toEqual(["Programming languages", "Frontend"]);
    });

    it("shows the empty state, not an error, and keeps ADD SKILL available", async () => {
      setup([userSkillsMock([])]);

      expect(await screen.findByText("No skills here")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(button("ADD SKILL")).toBeEnabled();
      expect(button("REMOVE SKILLS")).toBeDisabled();
    });

    it("shows the error state with Retry that repeats the request", async () => {
      const { user } = setup([userSkillsNetworkErrorMock(), userSkillsMock()]);

      expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load skills");
      await user.click(button("Retry"));

      await skillsLoaded();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows the texts in Polish", async () => {
      setup([userSkillsMock()], true, "pl");

      await skillsLoaded();
      expect(button("DODAJ UMIEJĘTNOŚĆ")).toBeEnabled();
      expect(button("USUŃ UMIEJĘTNOŚCI")).toBeEnabled();
    });
  });

  describe("read-only", () => {
    it("shows the skills without any button", async () => {
      setup([userSkillsMock()], false);

      await skillsLoaded();
      expect(screen.getByText("TypeScript")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("shows the empty state without any button", async () => {
      setup([userSkillsMock([])], false);

      expect(await screen.findByText("No skills here")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("Add skill", () => {
    const docker = sampleSkillOptions[0]!;

    async function openAddModal(...mocks: Mocks) {
      const view = setup([userSkillsMock(), ...mocks]);
      await skillsLoaded();
      await view.user.click(button("ADD SKILL"));
      const dialog = within(await screen.findByRole("dialog", { name: "Add skill" }));
      return { ...view, dialog };
    }

    const skillField = (dialog: Dialog) => dialog.getByRole("combobox", { name: "Skill" });

    async function chooseDocker(user: User, dialog: Dialog) {
      const field = skillField(dialog);
      await waitFor(() => expect(field).toBeEnabled());
      await user.click(field);
      await user.click(screen.getByRole("option", { name: "Docker" }));
    }

    async function chooseExpert(user: User, dialog: Dialog) {
      await user.click(dialog.getByRole("combobox", { name: "Skill mastery" }));
      await user.click(screen.getByRole("option", { name: "Expert" }));
    }

    it("offers the catalog without the skills the user has", async () => {
      const { user, dialog } = await openAddModal(skillOptionsMock());
      await waitFor(() => expect(skillField(dialog)).toBeEnabled());

      await user.click(skillField(dialog));

      // The catalog also holds TypeScript, which the user has.
      expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
        "Docker",
        "Vue",
      ]);
    });

    it("offers the five levels and no No mastery", async () => {
      const { user, dialog } = await openAddModal(skillOptionsMock());

      await user.click(dialog.getByRole("combobox", { name: "Skill mastery" }));

      expect(screen.getAllByRole("option").map((item) => item.textContent)).toEqual([
        "Beginner",
        "Elementary",
        "Intermediate",
        "Advanced",
        "Expert",
      ]);
    });

    it("keeps ADD disabled until both the skill and the mastery are chosen", async () => {
      const { user, dialog } = await openAddModal(skillOptionsMock());
      expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();

      await chooseDocker(user, dialog);
      expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled();

      await chooseExpert(user, dialog);
      expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
    });

    it("says under a field that it is required when the user leaves it empty", async () => {
      const { user, dialog } = await openAddModal(skillOptionsMock());
      await waitFor(() => expect(skillField(dialog)).toBeEnabled());
      expect(dialog.queryByText(/is required/)).not.toBeInTheDocument();

      act(() => skillField(dialog).focus());
      await user.tab();
      expect(dialog.getByText("Skill is required")).toBeInTheDocument();
      expect(dialog.queryByText("Skill mastery is required")).not.toBeInTheDocument();

      await user.tab();
      expect(dialog.getByText("Skill mastery is required")).toBeInTheDocument();

      await chooseDocker(user, dialog);
      await chooseExpert(user, dialog);
      expect(dialog.queryByText(/is required/)).not.toBeInTheDocument();
    });

    it("adds the skill, closes the modal and shows the skill in its category", async () => {
      const added = userSkill({
        id: "link-new",
        skillId: docker.id,
        name: docker.name,
        mastery: "EXPERT",
        category: docker.category,
      });
      const { user, dialog } = await openAddModal(
        skillOptionsMock(),
        addUserSkillMock(docker, "EXPERT"),
        userSkillsMock([...sampleUserSkills, added]),
      );
      await chooseDocker(user, dialog);
      await chooseExpert(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      const devOps = await screen.findByRole("region", { name: "DevOps" });
      expect(
        within(devOps).getByRole("button", { name: "Docker Mastery: Expert" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Skill added")).toBeInTheDocument();
    });

    it("says why there is nothing to choose when the user has every skill", async () => {
      const { dialog } = await openAddModal(skillOptionsMock([sampleSkillOptions[1]!]));

      expect(await dialog.findByText("There are no more skills to add.")).toBeInTheDocument();
      expect(skillField(dialog)).toBeDisabled();
    });

    it("shows a failed options request with Retry", async () => {
      const { user, dialog } = await openAddModal(
        skillOptionsNetworkErrorMock(),
        skillOptionsMock(),
      );

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "Failed to load the skills you can add.",
      );
      await user.click(dialog.getByRole("button", { name: "Retry" }));

      await waitFor(() => expect(skillField(dialog)).toBeEnabled());
    });

    it("shows CONFLICT under the Skill field and keeps the values", async () => {
      const { user, dialog } = await openAddModal(
        skillOptionsMock(),
        addUserSkillRefusedMock(docker.id, "EXPERT", "CONFLICT"),
        // After CONFLICT the list loads again.
        userSkillsMock(),
      );
      await chooseDocker(user, dialog);
      await chooseExpert(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByText("This skill is already in the list")).toBeInTheDocument();
      expect(skillField(dialog)).toHaveTextContent("Docker");
    });

    it.each([
      [
        "the user has it already",
        "CONFLICT",
        "This skill is already in the list",
        userSkillsMock([
          ...sampleUserSkills,
          userSkill({
            id: "link-new",
            skillId: docker.id,
            name: docker.name,
            mastery: "EXPERT",
            category: docker.category,
          }),
        ]),
      ],
      [
        "it left the catalog",
        "BAD_USER_INPUT",
        "This skill is not in the catalog any more",
        skillOptionsMock(sampleSkillOptions.slice(1)),
      ],
    ])(
      "keeps the name of a refused skill in the field, but not as a choice: %s",
      async (_reason, code, message, reload) => {
        const { user, dialog } = await openAddModal(
          skillOptionsMock(),
          addUserSkillRefusedMock(docker.id, "EXPERT", code),
          reload,
        );
        await chooseDocker(user, dialog);
        await chooseExpert(user, dialog);

        await user.click(dialog.getByRole("button", { name: "Add" }));

        // Add is disabled while the request runs too, so wait for the refusal before the reload.
        expect(await dialog.findByText(message)).toBeInTheDocument();
        await waitFor(() => expect(dialog.getByRole("button", { name: "Add" })).toBeDisabled());
        await waitFor(() => expect(skillField(dialog)).toBeEnabled());
        expect(skillField(dialog)).toHaveTextContent("Docker");
        await user.click(skillField(dialog));
        expect(screen.getByRole("option", { name: "Docker" })).toHaveAttribute(
          "aria-disabled",
          "true",
        );

        await user.click(screen.getByRole("option", { name: "Vue" }));
        expect(skillField(dialog)).toHaveTextContent("Vue");
        expect(dialog.getByRole("button", { name: "Add" })).toBeEnabled();
      },
    );

    it("says that the email is not verified", async () => {
      const { user, dialog } = await openAddModal(
        skillOptionsMock(),
        addUserSkillRefusedMock(docker.id, "EXPERT", "FORBIDDEN", "EMAIL_NOT_VERIFIED"),
      );
      await chooseDocker(user, dialog);
      await chooseExpert(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "Verify your email to change skills.",
      );
    });

    it("shows a failed request in the modal and keeps the values", async () => {
      const { user, dialog } = await openAddModal(
        skillOptionsMock(),
        addUserSkillNetworkErrorMock(docker.id, "EXPERT"),
      );
      await chooseDocker(user, dialog);
      await chooseExpert(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Add" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent("Something went wrong");
      expect(skillField(dialog)).toHaveTextContent("Docker");
      expect(dialog.getByRole("combobox", { name: "Skill mastery" })).toHaveTextContent("Expert");
    });

    it("starts empty again after CANCEL", async () => {
      const { user, dialog } = await openAddModal(skillOptionsMock(), skillOptionsMock());
      await chooseDocker(user, dialog);

      await user.click(dialog.getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      await user.click(button("ADD SKILL"));

      const reopened = within(await screen.findByRole("dialog", { name: "Add skill" }));
      await waitFor(() => expect(skillField(reopened)).toBeEnabled());
      expect(skillField(reopened)).not.toHaveTextContent("Docker");
    });
  });

  describe("Update skill", () => {
    const typescript = sampleUserSkills[1]!;

    async function openUpdateModal(...mocks: Mocks) {
      const view = setup([userSkillsMock(), ...mocks]);
      await skillsLoaded();
      await view.user.click(button(/TypeScript/));
      const dialog = within(await screen.findByRole("dialog", { name: "Update skill" }));
      return { ...view, dialog, mastery: dialog.getByRole("combobox", { name: "Skill mastery" }) };
    }

    it("shows the current values, with the Skill field and UPDATE disabled", async () => {
      const { dialog, mastery } = await openUpdateModal();

      const skill = dialog.getByRole("combobox", { name: "Skill" });
      expect(skill).toBeDisabled();
      expect(skill).toHaveTextContent("TypeScript");
      expect(mastery).toHaveTextContent("Advanced");
      expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
    });

    it("enables UPDATE only for another mastery", async () => {
      const { user, dialog, mastery } = await openUpdateModal();

      await user.click(mastery);
      await user.click(screen.getByRole("option", { name: "Expert" }));
      expect(dialog.getByRole("button", { name: "Update" })).toBeEnabled();

      await user.click(mastery);
      await user.click(screen.getByRole("option", { name: "Advanced" }));
      expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled();
    });

    it("updates the mastery and shows it in the list", async () => {
      const { user, dialog, mastery } = await openUpdateModal(
        updateUserSkillMock(typescript, "EXPERT"),
      );
      await user.click(mastery);
      await user.click(screen.getByRole("option", { name: "Expert" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(
        await screen.findByRole("button", { name: "TypeScript Mastery: Expert" }),
      ).toBeInTheDocument();
    });

    it("disables UPDATE when the skill is not in the list any more", async () => {
      const { user, dialog, mastery } = await openUpdateModal(
        updateUserSkillRefusedMock(typescript.id, "EXPERT", "NOT_FOUND"),
        userSkillsMock(sampleUserSkills.filter((skill) => skill.id !== typescript.id)),
      );
      await user.click(mastery);
      await user.click(screen.getByRole("option", { name: "Expert" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent("not in the list any more");
      await waitFor(() => expect(dialog.getByRole("button", { name: "Update" })).toBeDisabled());
    });

    it("keeps the chosen mastery and the old list when the backend refuses", async () => {
      const { user, dialog, mastery } = await openUpdateModal(
        updateUserSkillRefusedMock(typescript.id, "EXPERT", "FORBIDDEN"),
        // FORBIDDEN loads the list again.
        userSkillsMock(),
      );
      await user.click(mastery);
      await user.click(screen.getByRole("option", { name: "Expert" }));

      await user.click(dialog.getByRole("button", { name: "Update" }));

      expect(await dialog.findByRole("alert")).toHaveTextContent(
        "You cannot change this skill. It may have been removed from the list.",
      );
      expect(mastery).toHaveTextContent("Expert");
      // The open modal hides the page from the accessibility tree, so the list is read with `hidden`.
      expect(
        screen.getByRole("button", { name: "TypeScript Mastery: Advanced", hidden: true }),
      ).toBeInTheDocument();
    });
  });

  describe("Remove skills", () => {
    const ids = ["link-1", "link-3"];

    async function enterSelectionMode(...mocks: Mocks) {
      const view = setup([userSkillsMock(), ...mocks]);
      await skillsLoaded();
      await view.user.click(button("REMOVE SKILLS"));
      return view;
    }

    async function chooseTwo(user: User) {
      await user.click(button(/JavaScript/));
      await user.click(button(/React/));
    }

    async function askToRemove(user: User) {
      await chooseTwo(user);
      await user.click(button("Delete 2"));
      return within(await screen.findByRole("alertdialog", { name: "Remove skills" }));
    }

    it("starts with DELETE disabled and replaces the actions", async () => {
      await enterSelectionMode();

      expect(button("Delete")).toBeDisabled();
      expect(button("Cancel")).toHaveFocus();
      expect(screen.queryByRole("button", { name: "ADD SKILL" })).not.toBeInTheDocument();
    });

    it("chooses a skill instead of opening the Update modal, and counts the choice", async () => {
      const { user } = await enterSelectionMode();

      await chooseTwo(user);
      expect(button("Delete 2")).toBeEnabled();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(button(/React/));
      expect(button("Delete 1")).toBeEnabled();
    });

    it.each([
      ["CANCEL", (user: User) => user.click(button("Cancel"))],
      ["Escape", (user: User) => user.keyboard("{Escape}")],
    ])("leaves the mode with %s and clears the choice", async (_name, leave) => {
      const { user } = await enterSelectionMode();
      await chooseTwo(user);

      await leave(user);
      expect(button("REMOVE SKILLS")).toHaveFocus();
      await user.click(button("REMOVE SKILLS"));

      expect(button("Delete")).toBeDisabled();
    });

    it("keeps the choice when the confirmation is cancelled", async () => {
      const { user } = await enterSelectionMode();
      const dialog = await askToRemove(user);
      expect(screen.getByRole("alertdialog")).toHaveTextContent(
        "Are you sure you want to remove 2 skills?",
      );
      // Only the count is bold.
      expect(dialog.getByText("2 skills").tagName).toBe("STRONG");

      await user.click(dialog.getByRole("button", { name: "Cancel" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(button("Delete 2")).toBeInTheDocument();
    });

    it("removes the chosen skills, then leaves the mode", async () => {
      const { user } = await enterSelectionMode(
        removeUserSkillsMock(ids),
        userSkillsMock(sampleUserSkills.slice(1, 2)),
      );
      const dialog = await askToRemove(user);

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(await screen.findByRole("button", { name: "ADD SKILL" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /JavaScript/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "Frontend" })).not.toBeInTheDocument();
      expect(button(/TypeScript/)).toBeInTheDocument();
      await waitFor(() => expect(button("REMOVE SKILLS")).toHaveFocus());
    });

    it("moves the focus to ADD SKILL when the last skills are removed", async () => {
      // The ids go out in the order they were chosen.
      const all = [...ids, "link-2"];
      const { user } = await enterSelectionMode(removeUserSkillsMock(all), userSkillsMock([]));
      await chooseTwo(user);
      await user.click(button(/TypeScript/));
      await user.click(button("Delete 3"));
      const dialog = within(await screen.findByRole("alertdialog", { name: "Remove skills" }));

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      expect(await screen.findByText("No skills here")).toBeInTheDocument();
      await waitFor(() => expect(button("ADD SKILL")).toHaveFocus());
    });

    it("keeps the skills and the choice when the backend refuses", async () => {
      const { user } = await enterSelectionMode(removeUserSkillsRefusedMock(ids, "FORBIDDEN"));
      const dialog = await askToRemove(user);

      await user.click(dialog.getByRole("button", { name: "Confirm" }));

      expect(await screen.findByText("Could not remove the skills")).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(button(/JavaScript/)).toBeInTheDocument();
      expect(button("Delete 2")).toBeInTheDocument();
    });
  });
});
