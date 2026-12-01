import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { paletteColour } from "../../testing";
import { Button } from "../Button";
import { ConfirmModal } from "./ConfirmModal";

// The Remove skills modal of docs/pages/12-user-skills-page.md with placeholder texts.
function RemoveSkillsDemo({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function confirm() {
    setIsPending(true);
    // The "server": answers after a short delay, so the loading state is visible.
    await new Promise((resolve) => setTimeout(resolve, 300));
    setIsPending(false);
    setOpen(false);
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Remove skills</Button>
      <ConfirmModal
        open={open}
        onOpenChange={setOpen}
        title="Remove skills"
        message={
          <>
            Are you sure you want to remove <strong>{count} skills</strong>?
          </>
        }
        closeLabel="Close"
        confirmLabel="Confirm"
        cancelLabel="Cancel"
        onConfirm={confirm}
        isPending={isPending}
      />
    </>
  );
}

const meta = {
  title: "Shared/ConfirmModal",
  component: RemoveSkillsDemo,
  args: { count: 3 },
} satisfies Meta<typeof RemoveSkillsDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

const body = within(document.body);

export const Default: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove skills" }));
    const dialog = await body.findByRole("alertdialog", { name: "Remove skills" });
    // --color-modal-bg in light = #f5f5f7
    await expect(dialog).toHaveStyle({
      backgroundColor: paletteColour("--palette-grey-100"),
      width: "620px",
    });
    await expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    // Spacing from docs/design-tokens.md: 40 under the title, 44 above the buttons (Modal has 26 and 26).
    const header = within(dialog).getByRole("heading", { name: "Remove skills" }).parentElement;
    const footer = within(dialog).getByRole("button", { name: "Cancel" }).parentElement;
    await expect(header).toHaveStyle({ marginBottom: "40px" });
    await expect(footer).toHaveStyle({ marginTop: "44px" });
  },
};

export const Dark: Story = {
  globals: { theme: "dark" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove skills" }));
    const dialog = await body.findByRole("alertdialog", { name: "Remove skills" });
    // --color-modal-bg in dark = #454545
    await expect(dialog).toHaveStyle({ backgroundColor: paletteColour("--palette-grey-600") });
  },
};

export const ConfirmCloses: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove skills" }));
    const dialog = await body.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Confirm" }));
    await expect(await canvas.findByRole("button", { name: "Remove skills" })).toHaveFocus();
    await expect(body.queryByRole("alertdialog")).not.toBeInTheDocument();
  },
};
