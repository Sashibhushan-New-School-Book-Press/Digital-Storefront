// @vitest-environment jsdom
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Field } from "@/components/auth/auth-parts";

// The eye button on password fields (sign-in, sign-up, reset password):
// hidden by default, toggled by the button, and hidden again on submit.

function PasswordForm({ type = "password" }: { type?: string }) {
  const [value, setValue] = useState("");
  return (
    <form aria-label="Sign in" onSubmit={(event) => event.preventDefault()}>
      <Field id="password" label="Password" type={type} value={value} onChange={setValue} />
    </form>
  );
}

describe("Field with type=password", () => {
  it("starts hidden", () => {
    render(<PasswordForm />);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Show password" })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows and hides the password from the eye button, keeping what was typed", async () => {
    const user = userEvent.setup();
    render(<PasswordForm />);
    const input = screen.getByLabelText("Password");
    const eye = screen.getByRole("button", { name: "Show password" });

    await user.type(input, "Reader@2026");
    await user.click(eye);
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("Reader@2026");
    expect(eye).toHaveAttribute("aria-pressed", "true");

    await user.click(eye);
    expect(input).toHaveAttribute("type", "password");
    expect(eye).toHaveAttribute("aria-pressed", "false");
  });

  it("hides the password again when the form is sent", async () => {
    const user = userEvent.setup();
    render(<PasswordForm />);

    await user.click(screen.getByRole("button", { name: "Show password" }));
    fireEvent.submit(screen.getByRole("form", { name: "Sign in" }));

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("isn't the field the label finds, so getByLabel('Password') stays unambiguous", () => {
    render(<PasswordForm />);

    expect(screen.getAllByLabelText(/password/i)).toHaveLength(1);
  });
});

describe("Field with another type", () => {
  it("has no eye button", () => {
    render(<PasswordForm type="email" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
