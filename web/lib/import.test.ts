import { describe, expect, it } from "vitest";
import { parseCsv, readQuestions } from "./import";

const HEAD = "test,subject,topic,question,a,b,c,d,answer,explanation,access\n";
describe("question import", () => {
  it("reads quoted commas, quotes and line breaks", () => {
    expect(parseCsv('x,y\n"a, ""b""\nc",2\r\n')).toEqual([["x", "y"], ['a, "b"\nc', "2"]]);
  });
  it("accepts semicolons and a byte order mark", () => {
    expect(parseCsv("\uFEFFx;y\n1;2")).toEqual([["x", "y"], ["1", "2"]]);
  });
  it("turns a row into a question", () => {
    const { rows, errors } = readQuestions(`${HEAD}MDCAT,Biology,Cells,"What, exactly?",w,x,y,z,c,Because,free`, ["mdcat"]);
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({ test_id: "mdcat", body: "What, exactly?", correct: 2, is_premium: false });
  });
  it("names each bad row and keeps the good ones", () => {
    const { rows, errors } = readQuestions(`${HEAD}mdcat,B,,Q1,a,b,c,d,E,,\nmdcat,B,,Q2,a,a,c,d,A,,\nzzz,B,,Q3,a,b,c,d,A,,\nmdcat,B,,Q4,a,b,c,,A,,\nmdcat,B,,Q5,a,b,c,d,A,,\nmdcat,B,,Q5,a,b,c,d,A,,`, ["mdcat"]);
    expect(rows).toHaveLength(1);
    expect(rows[0].is_premium).toBe(true);
    expect(errors.map((e) => e.slice(0, 5))).toEqual(["Row 2", "Row 3", "Row 4", "Row 5", "Row 7"]);
  });
  it("explains missing columns", () => {
    expect(readQuestions("question,a\nx,y", ["mdcat"]).errors[0]).toContain("test, subject, b, c, d, answer");
  });
});
