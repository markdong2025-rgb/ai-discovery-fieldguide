import { beforeEach, describe, expect, it } from "vitest";
import {
  clearSampleNext,
  peekSampleNext,
  rememberSampleNext,
  samplePathFromSearch,
  sampleSignInHref,
} from "./sample-access";

beforeEach(() => {
  sessionStorage.clear();
});

describe("sample sign-in return path", () => {
  it("sends anonymous visitors through /login and ignores other next paths", () => {
    expect(sampleSignInHref("/sample/mentions")).toBe("/login?next=%2Fsample%2Fmentions");
    expect(sampleSignInHref("/sample")).toBe("/login?next=%2Fsample%2Foverview");
    expect(samplePathFromSearch("?next=%2Fsample%2Fcitations")).toBe("/sample/citations");
    expect(samplePathFromSearch("?next=https://evil.example")).toBeNull();
    expect(samplePathFromSearch("?next=/panel")).toBeNull();
    expect(samplePathFromSearch("?next=//sample/overview")).toBeNull();
  });

  it("remembers only a sample path for the browser that asked", () => {
    rememberSampleNext("/sample/overview");
    expect(peekSampleNext()).toBe("/sample/overview");
    rememberSampleNext("/welcome");
    expect(peekSampleNext()).toBe("/sample/overview");
    clearSampleNext();
    expect(peekSampleNext()).toBeNull();
  });
});
