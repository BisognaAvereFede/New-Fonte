import { useEffect, useRef } from "react"
import { Extension, type Editor } from "@tiptap/core"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Markdown } from "@tiptap/markdown"
import { TaskList } from "@tiptap/extension-task-list"
import { TaskItem } from "@tiptap/extension-task-item"
import { TableKit } from "@tiptap/extension-table"

const ListIndent = Extension.create({
  name: "namiListIndent",
  priority: 110,
  addKeyboardShortcuts() {
    const changeIndent = (outdent: boolean) => {
      const item = this.editor.isActive("taskItem") ? "taskItem" : "listItem"
      const command = outdent ? this.editor.commands.liftListItem : this.editor.commands.sinkListItem
      return this.editor.isActive(item) && command(item)
    }
    return {
      Tab: () => changeIndent(false),
      "Shift-Tab": () => changeIndent(true),
    }
  },
})

const extensions = [StarterKit, Markdown, TaskList, TaskItem.configure({ nested: true }), TableKit, ListIndent]

export function NamiMarkdownEditor({ value, onChange, onSubmit, disabled, placeholder, onFiles }: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled: boolean
  placeholder: string
  onFiles: (files: FileList) => boolean
}) {
  const callbacks = useRef({ onChange, onSubmit, onFiles })
  callbacks.current = { onChange, onSubmit, onFiles }
  const editor: Editor | null = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    editable: !disabled,
    onUpdate: ({ editor }) => callbacks.current.onChange(editor.getMarkdown()),
    editorProps: {
      attributes: {
        class: "nami-markdown nami-markdown-editor",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": placeholder,
        "data-placeholder": placeholder,
      },
      handleKeyDown: (_, event) => {
        if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return false
        if (event.shiftKey) {
          if (editor?.isActive("taskItem")) return editor.commands.splitListItem("taskItem")
          if (editor?.isActive("listItem")) return editor.commands.splitListItem("listItem")
          return false
        }
        event.preventDefault()
        callbacks.current.onSubmit()
        return true
      },
      handlePaste: (_, event) => {
        const files = event.clipboardData?.files
        const text = event.clipboardData?.getData("text/plain") ?? ""
        if (files?.length && callbacks.current.onFiles(files) && !text) return true
        if (event.clipboardData?.getData("text/html") || !editor || editor.isActive("codeBlock")) return false
        const hasMarkdown = /^(?:[ \t]*(?:[-+*]|\d+\.) |#{1,6} |>|\x60{3}|~{3}|\|)|\*\*|__|~~|\x60|\]\(/m.test(text)
        return hasMarkdown && editor.commands.insertContent(text, { contentType: "markdown" })
      },
    },
  })

  useEffect(() => {
    if (editor && editor.getMarkdown() !== value) {
      editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false })
    }
  }, [editor, value])

  useEffect(() => { editor?.setEditable(!disabled, false) }, [editor, disabled])

  return <EditorContent editor={editor} />
}
