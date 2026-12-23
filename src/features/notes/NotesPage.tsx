import React from 'react';
import { useNotesStore } from './useNotesStore';
import { NotebookLibrary } from './components/NotebookLibrary';
import { NoteEditorPage } from './components/NoteEditorPage';
import { importFileAsPages } from './utils/documentImporter';

export function NotesPage() {
  const store = useNotesStore();

  if (store.activeNotebookId && store.activeNotebook) {
    return (
      <NoteEditorPage
        notebook={store.activeNotebook}
        folders={store.folders}
        activePageIndex={store.activePageIndex}
        store={store}
        onBack={() => store.setActiveNotebook(null)}
      />
    );
  }

  return (
    <NotebookLibrary
      notebooks={store.notebooks}
      folders={store.folders}
      onOpenNotebook={(id) => store.setActiveNotebook(id)}
      onCreateNotebook={(title, color, folderId) =>
        store.addNotebook(title, color, folderId, 'page')
      }
      onCreateWhiteboard={(title, color, folderId) =>
        store.addNotebook(title, color, folderId, 'whiteboard')
      }
      onImportDocument={async (file) => {
        const pages = await importFileAsPages(file);
        const title = file.name.replace(/\.[^/.]+$/, '');
        const id = store.createNotebookWithPages(title, pages, '#3b82f6');
        return id;
      }}
      onDeleteNotebook={(id) => store.deleteNotebook(id)}
      onUpdateNotebook={(id, patch) => store.updateNotebook(id, patch)}
      onCreateFolder={(name, color, parentId) =>
        store.addFolder(name, color, parentId)
      }
      onDeleteFolder={(id) => store.deleteFolder(id)}
      onUpdateFolder={(id, patch) => store.updateFolder(id, patch)}
    />
  );
}
