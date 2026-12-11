import { toPdfFileName } from "./cv-pdf-file-name";

const NO_OWNER = { lastName: null, firstName: null, position: null };

describe("toPdfFileName", () => {
  it("joins last name, first name and position with hyphens", () => {
    expect(
      toPdfFileName({
        lastName: "Nowak",
        firstName: "Anna",
        position: "Senior Developer",
        name: "Main CV",
      }),
    ).toBe("Nowak-Anna-Senior-Developer.pdf");
  });

  it("leaves out a part that the owner does not have", () => {
    expect(
      toPdfFileName({ lastName: "Nowak", firstName: "Anna", position: null, name: "Main CV" }),
    ).toBe("Nowak-Anna.pdf");
    expect(
      toPdfFileName({ lastName: null, firstName: "Anna", position: "Developer", name: "Main CV" }),
    ).toBe("Anna-Developer.pdf");
  });

  it("removes punctuation, repeated separators and accents from Latin letters", () => {
    expect(
      toPdfFileName({
        lastName: " Żółć-Nowak ",
        firstName: "Zoë (Ann)",
        position: "Café, Dev!",
        name: "x",
      }),
    ).toBe("Zołc-Nowak-Zoe-Ann-Cafe-Dev.pdf");
  });

  it("keeps Cyrillic letters", () => {
    expect(
      toPdfFileName({ lastName: "Иванов", firstName: "Анна", position: null, name: "x" }),
    ).toBe("Иванов-Анна.pdf");
  });

  it("uses the CV name in lower case when the owner has no name and no position", () => {
    expect(toPdfFileName({ ...NO_OWNER, name: "Software Engineer, 5 years" })).toBe(
      "software-engineer-5-years.pdf",
    );
  });

  it("gives cv.pdf when nothing has a letter or digit", () => {
    expect(toPdfFileName({ ...NO_OWNER, name: "!!! ---" })).toBe("cv.pdf");
  });

  it("cuts a very long name and leaves no hyphen at the end", () => {
    const result = toPdfFileName({
      lastName: "a".repeat(99),
      firstName: "b",
      position: null,
      name: "x",
    });

    expect(result).toBe(`${"a".repeat(99)}.pdf`);
  });
});
