import { render } from "@testing-library/react";
import { EditorView } from "codemirror";
import { describe, expect, it, vi } from "vitest";
import { YamlEditor, type YamlEditorContainer } from "./YamlEditor.tsx";

describe("YamlEditor", () => {
  it("exposes full document content beyond rendered lines via getYamlDocument and EditorView.findFromDOM", () => {
    const lines = Array.from({ length: 250 }, (_, i) => `key_${i}: value_${i}`);
    const longDoc = `${lines.join("\n")}\n`;

    const { container, rerender, unmount } = render(
      <YamlEditor value={longDoc} onChange={vi.fn()} readOnly />,
    );

    const editorHost = container.firstElementChild as YamlEditorContainer;
    expect(editorHost.getYamlDocument).toBeTypeOf("function");
    expect(editorHost.getYamlDocument?.()).toBe(longDoc);
    expect(EditorView.findFromDOM(editorHost)?.state.doc.toString()).toBe(
      longDoc,
    );

    const updatedDoc = `${longDoc}key_250: value_250\n`;
    rerender(<YamlEditor value={updatedDoc} onChange={vi.fn()} readOnly />);
    expect(editorHost.getYamlDocument?.()).toBe(updatedDoc);

    unmount();
    expect(editorHost.getYamlDocument).toBeUndefined();
  });
});
