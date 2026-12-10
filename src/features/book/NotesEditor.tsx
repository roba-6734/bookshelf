import { Placeholder } from '@tiptap/extensions';
import { Markdown } from '@tiptap/markdown';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useMemo } from 'react';
import { library } from '../../data/library';
import { createAutosaver, type SaveState } from '../../lib/autosave';
import styles from './NotesEditor.module.css';

interface Props {
  bookId: string;
  initialMarkdown: string;
  labelledBy: string;
  onSaveState: (s: SaveState) => void;
}

/**
 * WYSIWYG writing that is stored as Markdown. Markdown shortcuts work as you
 * type (# heading, > quote, - list, **bold**, _italic_). Saves itself.
 */
export function NotesEditor({ bookId, initialMarkdown, labelledBy, onSaveState }: Props) {
  const saver = useMemo(
    () => createAutosaver((md: string) => library.saveNote(bookId, md), onSaveState),
    [bookId], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false, underline: false, code: false, codeBlock: false }),
      Markdown,
      Placeholder.configure({ placeholder: 'What did you think? What stayed with you?' }),
    ],
    content: initialMarkdown,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        class: styles.prose!,
        'aria-labelledby': labelledBy,
        'aria-multiline': 'true',
        role: 'textbox',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor }) => saver.queue(editor.getMarkdown()),
  });

  // Never lose words: save on tab hide and when the book closes.
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && void saver.flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      void saver.flush();
    };
  }, [saver]);

  return <EditorContent editor={editor} className={styles.editor} />;
}
