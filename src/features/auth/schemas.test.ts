import { describe, expect, it } from "vitest";
import { signInSchema, signUpSchema, type SignUpValues } from "./schemas";

const rider: SignUpValues = {
  role: "rider",
  name: "Ada Obi",
  email: "Ada@Example.com ",
  phone: "+234 801 234 5678",
  password: "secret-pass-1",
  confirmPassword: "secret-pass-1",
  vehicle: "",
  color: "",
  plate: "",
  // acceptDemo: true,
};
const driver: SignUpValues = {
  ...rider,
  role: "driver",
  vehicle: "Toyota Corolla",
  color: "Silver",
  plate: "abc-123de",
};

const messages = (v: SignUpValues) => {
  const r = signUpSchema.safeParse(v);
  return r.success
    ? []
    : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("rider sign-up", () => {
  it("accepts a valid rider and tidies the email", () => {
    const r = signUpSchema.safeParse(rider);
    expect(r.success && r.data.email).toBe("ada@example.com");
  });

  it("does not ask a rider for vehicle details", () =>
    expect(messages(rider)).toEqual([]));

  it.each([
    ["a short name", { name: "A" }, "name: Enter your full name"],
    [
      "a bad email",
      { email: "not-an-email" },
      "email: Enter a valid email address",
    ],
    ["a bad phone", { phone: "12" }, "phone: Enter a valid phone number"],
    [
      "a short password",
      { password: "a1", confirmPassword: "a1" },
      "password: Use at least 8 characters",
    ],
    [
      "a password with no number",
      { password: "onlyletters", confirmPassword: "onlyletters" },
      "password: Include at least one number",
    ],
    [
      "a password with no letter",
      { password: "12345678", confirmPassword: "12345678" },
      "password: Include at least one letter",
    ],
    [
      "a very long password",
      { password: "a1".repeat(40), confirmPassword: "a1".repeat(40) },
      "password: Use 72 characters or fewer",
    ],
  ])("rejects %s", (_name, patch, expected) => {
    expect(messages({ ...rider, ...patch })).toContain(expected);
  });

  it("rejects a confirmation that does not match", () => {
    expect(messages({ ...rider, confirmPassword: "different-1" })).toContain(
      "confirmPassword: Passwords do not match",
    );
  });

  // it("requires the demo acknowledgement", () => {
  //   expect(messages({ ...rider, acceptDemo: false })).toContain(
  //     "acceptDemo: Please confirm to continue",
  //   );
  // });
});

describe("driver sign-up", () => {
  it("accepts a valid driver", () => expect(messages(driver)).toEqual([]));

  it("requires the vehicle details", () => {
    const m = messages({ ...driver, vehicle: "", color: "", plate: "" });
    expect(m).toEqual(
      expect.arrayContaining([
        "vehicle: Enter your car make and model",
        "color: Enter the car colour",
        "plate: Use a format like ABC-123DE",
      ]),
    );
  });

  it.each(["ABC123DE", "abc-123de", "LND-001AA"])(
    "accepts the plate %s",
    (plate) => {
      expect(messages({ ...driver, plate })).toEqual([]);
    },
  );

  it.each(["AB-123CD", "ABCD-123EF", "123-ABCDE", "ABC-12DE"])(
    "rejects the plate %s",
    (plate) => {
      expect(messages({ ...driver, plate })).toContain(
        "plate: Use a format like ABC-123DE",
      );
    },
  );
});

describe("sign-in", () => {
  it("accepts an email and password", () => {
    expect(
      signInSchema.safeParse({ email: "ada@example.com", password: "x" })
        .success,
    ).toBe(true);
  });
  it("asks for both", () => {
    const r = signInSchema.safeParse({ email: "", password: "" });
    expect(r.success).toBe(false);
  });
  it("does not judge password strength when signing in", () => {
    expect(
      signInSchema.safeParse({ email: "ada@example.com", password: "a" })
        .success,
    ).toBe(true);
  });
});
