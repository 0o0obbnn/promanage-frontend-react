import { describe, it, expect } from "vitest";
import { sanitizeHighlightHtml } from "../security";

describe("sanitizeHighlightHtml（H4 回归：搜索高亮 XSS 消毒）", () => {
  it("应保留后端高亮标记 em/strong", () => {
    expect(sanitizeHighlightHtml("前置<em>关键词</em>后置")).toBe(
      "前置<em>关键词</em>后置",
    );
    expect(sanitizeHighlightHtml("<strong>关键词</strong>")).toBe(
      "<strong>关键词</strong>",
    );
  });

  it("应剥离 script 注入（含内容）", () => {
    const out = sanitizeHighlightHtml(
      '<script>alert("xss")</script>正常<em>高亮</em>',
    );
    expect(out).not.toContain("<script");
    expect(out).not.toContain("alert");
    expect(out).toContain("<em>高亮</em>");
  });

  it("应剥离事件属性与危险标签", () => {
    const out = sanitizeHighlightHtml(
      '<em onmouseover="alert(1)" onclick="alert(2)">关键词</em><img src=x onerror=alert(3)>',
    );
    expect(out).not.toContain("onmouseover");
    expect(out).not.toContain("onclick");
    expect(out).not.toContain("onerror");
    expect(out).not.toContain("<img");
    expect(out).toContain("<em>关键词</em>");
  });

  it("纯文本标题应原样保留", () => {
    expect(sanitizeHighlightHtml("普通标题文本")).toBe("普通标题文本");
  });
});
