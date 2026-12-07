import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { FormModal } from "../form-modal";

describe("FormModal focus", () => {
  it("focuses the dialog, not the first input", () => {
    render(
      <FormModal open onOpenChange={() => {}} title="T">
        <input aria-label="name" />
      </FormModal>
    );
    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  it("focuses the first input when autoFocus is set", () => {
    render(
      <FormModal open onOpenChange={() => {}} title="T" autoFocus>
        <input aria-label="name" />
      </FormModal>
    );
    expect(screen.getByLabelText("name")).toHaveFocus();
  });
});
