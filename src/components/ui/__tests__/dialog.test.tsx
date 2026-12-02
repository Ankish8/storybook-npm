import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "../dialog";

describe("Dialog", () => {
  it("renders trigger and opens on click", async () => {
    render(
      <Dialog>
        <DialogTrigger>Open Dialog</DialogTrigger>
        <DialogContent>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>
            Dialog description for accessibility
          </DialogDescription>
        </DialogContent>
      </Dialog>
    );

    // Initially dialog content should not be visible
    expect(screen.queryByText("Dialog Title")).not.toBeInTheDocument();

    // Click trigger to open
    fireEvent.click(screen.getByText("Open Dialog"));

    // Dialog should now be visible
    await waitFor(() => {
      expect(screen.getByText("Dialog Title")).toBeInTheDocument();
    });
  });

  it("has a 12px corner radius", () => {
    render(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Rounded Dialog</DialogTitle>
          <DialogDescription>Corner radius check</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole("dialog")).toHaveClass("rounded-xl");
  });

  it("places the close button inside the content padding", () => {
    render(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Close Position</DialogTitle>
          <DialogDescription>Close button position check</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole("button", { name: "Close" })).toHaveClass("right-6", "top-6");
    expect(screen.getByText("Close Position")).toHaveClass("pr-6");
  });

  it("does not reserve title space when the close button is hidden", () => {
    render(
      <Dialog open={true}>
        <DialogContent hideCloseButton>
          <DialogTitle>No Close</DialogTitle>
          <DialogDescription>Hidden close button check</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText("No Close")).not.toHaveClass("pr-6");
  });

  it("renders with controlled open state", () => {
    render(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Controlled Dialog</DialogTitle>
          <DialogDescription>Controlled dialog description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByText("Controlled Dialog")).toBeInTheDocument();
  });

  it("calls onOpenChange when closed", async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open={true} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Test Dialog</DialogTitle>
          <DialogDescription>Test dialog description</DialogDescription>
          <DialogClose data-testid="close-btn">Close</DialogClose>
        </DialogContent>
      </Dialog>
    );

    fireEvent.click(screen.getByTestId("close-btn"));

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("shows close button by default", () => {
    render(
      <Dialog open={true}>
        <DialogContent>
          <DialogTitle>Test</DialogTitle>
          <DialogDescription>Test description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByRole("button", { name: /close/i })).toBeInTheDocument();
  });

  it("hides close button when hideCloseButton is true", () => {
    render(
      <Dialog open={true}>
        <DialogContent hideCloseButton>
          <DialogTitle>Test</DialogTitle>
          <DialogDescription>Test description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(
      screen.queryByRole("button", { name: /close/i })
    ).not.toBeInTheDocument();
  });

  it("renders with different sizes", () => {
    const { rerender } = render(
      <Dialog open={true}>
        <DialogContent size="sm" data-testid="dialog-content">
          <DialogTitle>Small Dialog</DialogTitle>
          <DialogDescription>Small dialog description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByTestId("dialog-content")).toHaveClass("max-w-sm");

    rerender(
      <Dialog open={true}>
        <DialogContent size="lg" data-testid="dialog-content">
          <DialogTitle>Large Dialog</DialogTitle>
          <DialogDescription>Large dialog description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByTestId("dialog-content")).toHaveClass("max-w-2xl");

    rerender(
      <Dialog open={true}>
        <DialogContent size="xl" data-testid="dialog-content">
          <DialogTitle>XL Dialog</DialogTitle>
          <DialogDescription>XL dialog description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByTestId("dialog-content")).toHaveClass("max-w-4xl");
  });

  it("applies default size when not specified", () => {
    render(
      <Dialog open={true}>
        <DialogContent data-testid="dialog-content">
          <DialogTitle>Default Dialog</DialogTitle>
          <DialogDescription>Default dialog description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByTestId("dialog-content")).toHaveClass("max-w-lg");
  });

  // The CLI adds a tw- prefix to these classes. Consumers' tests guard the same
  // 20px gutter, so keep the class strings in sync with the component.
  it.each(["sm", "default", "lg", "xl"] as const)(
    "keeps a 20px mobile gutter on the %s size",
    (size) => {
      render(
        <Dialog open={true}>
          <DialogContent size={size} data-testid="dialog-content">
            <DialogTitle>Gutter</DialogTitle>
            <DialogDescription>Mobile gutter check</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      const content = screen.getByTestId("dialog-content");
      expect(content).toHaveClass("w-[calc(100%-40px)]", "md:w-full");
      expect(content).not.toHaveClass("w-full");
    }
  );

  it("uses its own inset instead of the 20px gutter on the full size", () => {
    render(
      <Dialog open={true}>
        <DialogContent size="full" data-testid="dialog-content">
          <DialogTitle>Full</DialogTitle>
          <DialogDescription>Full size check</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    const content = screen.getByTestId("dialog-content");
    expect(content).toHaveClass("w-[calc(100%-2rem)]");
    expect(content).not.toHaveClass("w-[calc(100%-40px)]");
  });

  it("applies custom className to DialogContent", () => {
    render(
      <Dialog open={true}>
        <DialogContent className="custom-class" data-testid="dialog-content">
          <DialogTitle>Test</DialogTitle>
          <DialogDescription>Test description</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    expect(screen.getByTestId("dialog-content")).toHaveClass("custom-class");
  });

  describe("DialogHeader", () => {
    it("renders with correct styling", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogHeader data-testid="header">Header Content</DialogHeader>
            <DialogDescription>Description for accessibility</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("header")).toHaveClass("flex", "flex-col");
    });

    it("applies custom className", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogHeader className="custom-header" data-testid="header">
              Header
            </DialogHeader>
            <DialogDescription>Description for accessibility</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("header")).toHaveClass("custom-header");
    });
  });

  describe("DialogFooter", () => {
    it("renders with correct styling", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test</DialogTitle>
            <DialogDescription>Description for accessibility</DialogDescription>
            <DialogFooter data-testid="footer">Footer Content</DialogFooter>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("footer")).toHaveClass("flex");
    });

    it("applies custom className", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test</DialogTitle>
            <DialogDescription>Description for accessibility</DialogDescription>
            <DialogFooter className="custom-footer" data-testid="footer">
              Footer
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("footer")).toHaveClass("custom-footer");
    });
  });

  describe("DialogTitle", () => {
    it("renders with correct styling", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle data-testid="title">Title</DialogTitle>
            <DialogDescription>Description for accessibility</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("title")).toHaveClass(
        "text-lg",
        "font-semibold"
      );
    });

    it("applies custom className", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle className="custom-title" data-testid="title">
              Title
            </DialogTitle>
            <DialogDescription>Description for accessibility</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("title")).toHaveClass("custom-title");
    });
  });

  describe("DialogDescription", () => {
    it("renders with correct styling", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test Title</DialogTitle>
            <DialogDescription data-testid="desc">
              Description text
            </DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("desc")).toHaveClass("text-sm");
    });

    it("applies custom className", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test Title</DialogTitle>
            <DialogDescription className="custom-desc" data-testid="desc">
              Description
            </DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByTestId("desc")).toHaveClass("custom-desc");
    });
  });

  describe("Accessibility", () => {
    it("has proper dialog role", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Accessible Dialog</DialogTitle>
            <DialogDescription>This dialog is accessible</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    it("close button has accessible name", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test</DialogTitle>
            <DialogDescription>Test description</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(
        screen.getByRole("button", { name: /close/i })
      ).toBeInTheDocument();
    });

    it("provides sr-only description when none is provided", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test Title Only</DialogTitle>
          </DialogContent>
        </Dialog>
      );

      // Should have a hidden description for screen readers
      const srOnlyDescription = screen.getByText("Dialog content");
      expect(srOnlyDescription).toBeInTheDocument();
      expect(srOnlyDescription).toHaveClass("sr-only");
    });

    it("does not add sr-only description when DialogDescription is provided", () => {
      render(
        <Dialog open={true}>
          <DialogContent>
            <DialogTitle>Test</DialogTitle>
            <DialogDescription>Custom description</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      // Should have the custom description
      expect(screen.getByText("Custom description")).toBeInTheDocument();
      // Should NOT have the fallback sr-only description
      expect(screen.queryByText("Dialog content")).not.toBeInTheDocument();
    });
  });
});
