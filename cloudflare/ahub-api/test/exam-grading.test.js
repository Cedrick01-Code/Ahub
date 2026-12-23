import test from "node:test";
import assert from "node:assert/strict";
import { gradeExamAnswers } from "../src/data.js";

test("grades single choice and true/false answers", () => {
  const result = gradeExamAnswers([
    { _id: "one", type: "single_choice", answerKey: "A", marks: 2 },
    { _id: "two", type: "true_false", answerKey: "True", marks: 1 },
  ], { one: "a", two: "True" });
  assert.deepEqual(result, { earned: 3, total: 3, percentage: 100 });
});

test("grades multiple-choice answers without depending on selection order", () => {
  const result = gradeExamAnswers([
    { _id: "multi", type: "multiple_choice", answerKey: ["A", "C"], marks: 2 },
  ], { multi: ["C", "A"] });
  assert.equal(result.earned, 2);
  assert.equal(result.percentage, 100);
});

test("grades matching maps by each left-side item", () => {
  const result = gradeExamAnswers([
    { _id: "match", type: "matching", answerKey: { Cow: "Calf", Hen: "Chick" }, marks: 4 },
  ], { match: { Hen: "Chick", Cow: "Calf" } });
  assert.equal(result.earned, 4);
});

test("grades ordering questions in the exact correct sequence", () => {
  const questions = [{ _id: "order", type: "ordering", answerKey: ["Prepare", "Plant", "Water"], marks: 3 }];
  assert.equal(gradeExamAnswers(questions, { order: ["Prepare", "Plant", "Water"] }).percentage, 100);
  assert.equal(gradeExamAnswers(questions, { order: ["Plant", "Prepare", "Water"] }).percentage, 0);
});

test("returns a weighted percentage for partially correct answers", () => {
  const result = gradeExamAnswers([
    { _id: "a", type: "single_choice", answerKey: "yes", marks: 3 },
    { _id: "b", type: "single_choice", answerKey: "yes", marks: 1 },
  ], { a: "yes", b: "no" });
  assert.deepEqual(result, { earned: 3, total: 4, percentage: 75 });
});
