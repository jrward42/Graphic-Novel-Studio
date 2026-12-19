/**
 * Store - Graphic Novel Studio State Management & Persistence
 */

import { deleteProjectAssets } from './db.js';

const STORAGE_KEY = 'graphic_novel_studio_data_v1';

export const SIZE_PRESETS = {
  'us-comic': {
    id: 'us-comic',
    name: 'US Comic (Standard)',
    width: 800,
    height: 1240,
    desc: '6.625" × 10.25" • Classic DC/Marvel ratio'
  },
  'manga': {
    id: 'manga',
    name: 'Manga (Tankōbon)',
    width: 800,
    height: 1200,
    desc: '5.0" × 7.5" • Japanese B6 format'
  },
  'european': {
    id: 'european',
    name: 'European Album (A4)',
    width: 850,
    height: 1200,
    desc: '8.3" × 11.7" • Franco-Belgian BD style'
  },
  'webtoon': {
    id: 'webtoon',
    name: 'Webtoon Strip',
    width: 800,
    height: 1600,
    desc: 'Vertical scrolling mobile format'
  },
  'square': {
    id: 'square',
    name: 'Square Novel',
    width: 900,
    height: 900,
    desc: '1:1 Ratio • Graphic memoir format'
  },
  'custom': {
    id: 'custom',
    name: 'Custom Dimensions',
    width: 800,
    height: 1200,
    desc: 'User-specified width & height'
  }
};

/**
 * Generate a unique ID with prefix
 */
export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

/**
 * Create a fresh default page object
 */
export function createDefaultPage(pageNumber = 1, options = {}) {
  return {
    id: generateId('page'),
    pageNumber,
    title: options.title || `Page ${pageNumber}`,
    createdAt: Date.now(),
    panels: options.panels ? JSON.parse(JSON.stringify(options.panels)) : []
  };
}

/**
 * Create a fresh default project object
 */
export function createDefaultProject(title = 'My Graphic Novel', presetKey = 'us-comic', customWidth = 800, customHeight = 1240) {
  const preset = SIZE_PRESETS[presetKey] || SIZE_PRESETS['us-comic'];
  const width = presetKey === 'custom' ? (parseInt(customWidth, 10) || 800) : preset.width;
  const height = presetKey === 'custom' ? (parseInt(customHeight, 10) || 1240) : preset.height;

  const initialPage = createDefaultPage(1);
  return {
    id: generateId('proj'),
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    settings: {
      preset: presetKey,
      width,
      height,
      unit: 'px'
    },
    pages: [initialPage]
  };
}

class Store {
  constructor() {
    this.listeners = new Set();
    this.state = this.loadState();
  }

  /**
   * Load stored state or initialize default
   */
  loadState() {
    try {
      const serialized = localStorage.getItem(STORAGE_KEY);
      if (serialized) {
        const parsed = JSON.parse(serialized);
        if (parsed.projects && parsed.projects.length > 0) {
          // Normalize existing projects with settings if missing
          parsed.projects.forEach(p => {
            if (!p.settings) {
              p.settings = {
                preset: 'us-comic',
                width: 800,
                height: 1240,
                unit: 'px'
              };
            }
          });
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not load existing projects, initializing default:', e);
    }

    // Default initial state
    const defaultProj = createDefaultProject('Chronicles of Tomorrow', 'us-comic');
    return {
      activeProjectId: defaultProj.id,
      activePageId: defaultProj.pages[0].id,
      projects: [defaultProj]
    };
  }

  /**
   * Persist current state to localStorage
   */
  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      this.notify();
    } catch (e) {
      console.error('Error saving state to localStorage:', e);
    }
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch (err) {
        console.error('Error in state listener:', err);
      }
    }
  }

  /* ========================================================================
     Project Methods
     ======================================================================== */

  getProjects() {
    return this.state.projects;
  }

  getActiveProject() {
    const proj = this.state.projects.find(p => p.id === this.state.activeProjectId);
    return proj || this.state.projects[0];
  }

  getActivePage() {
    const project = this.getActiveProject();
    if (!project || !project.pages || project.pages.length === 0) return null;
    const page = project.pages.find(p => p.id === this.state.activePageId);
    return page || project.pages[0];
  }

  setActiveProject(projectId) {
    const target = this.state.projects.find(p => p.id === projectId);
    if (!target) return;
    this.state.activeProjectId = projectId;
    this.state.activePageId = target.pages[0]?.id || null;
    this.saveState();
  }

  createProject(title = 'Untitled Graphic Novel', presetKey = 'us-comic', customWidth = 800, customHeight = 1240) {
    const trimmedTitle = title.trim() || 'Untitled Graphic Novel';
    const newProj = createDefaultProject(trimmedTitle, presetKey, customWidth, customHeight);
    this.state.projects.unshift(newProj);
    this.state.activeProjectId = newProj.id;
    this.state.activePageId = newProj.pages[0].id;
    this.saveState();
    return newProj;
  }

  updateProjectSettings(projectId, newSettings) {
    const project = this.state.projects.find(p => p.id === projectId);
    if (!project) return;
    project.settings = {
      ...project.settings,
      ...newSettings
    };
    project.updatedAt = Date.now();
    this.saveState();
  }

  renameProject(projectId, newTitle) {
    const project = this.state.projects.find(p => p.id === projectId);
    if (!project) return;
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;
    project.title = cleanTitle;
    project.updatedAt = Date.now();
    this.saveState();
  }

  async deleteProject(projectId) {
    // Clean up assets in IndexedDB
    try {
      await deleteProjectAssets(projectId);
    } catch (e) {
      console.warn('Could not clean up assets for project', projectId, e);
    }

    if (this.state.projects.length <= 1) {
      // Keep at least one project, replace with a fresh one if all deleted
      const fresh = createDefaultProject('Untitled Graphic Novel');
      this.state.projects = [fresh];
      this.state.activeProjectId = fresh.id;
      this.state.activePageId = fresh.pages[0].id;
    } else {
      this.state.projects = this.state.projects.filter(p => p.id !== projectId);
      if (this.state.activeProjectId === projectId) {
        this.state.activeProjectId = this.state.projects[0].id;
        this.state.activePageId = this.state.projects[0].pages[0]?.id || null;
      }
    }
    this.saveState();
  }

  /* ========================================================================
     Page Methods
     ======================================================================== */

  addPage(projectId = this.state.activeProjectId, options = {}) {
    const project = this.state.projects.find(p => p.id === projectId);
    if (!project) return null;

    let newPage;
    if (options.duplicatePageId) {
      const sourcePage = project.pages.find(p => p.id === options.duplicatePageId);
      newPage = createDefaultPage(1, {
        title: `${sourcePage ? sourcePage.title : 'Page'} (Copy)`,
        panels: sourcePage?.panels || []
      });
    } else {
      newPage = createDefaultPage(project.pages.length + 1);
    }

    if (options.insertAfterId) {
      const insertIndex = project.pages.findIndex(p => p.id === options.insertAfterId);
      if (insertIndex !== -1) {
        project.pages.splice(insertIndex + 1, 0, newPage);
      } else {
        project.pages.push(newPage);
      }
    } else {
      project.pages.push(newPage);
    }

    // Re-index all page numbers sequentially
    project.pages.forEach((p, idx) => {
      p.pageNumber = idx + 1;
      p.title = `Page ${idx + 1}`;
    });

    project.updatedAt = Date.now();
    this.state.activePageId = newPage.id;
    this.saveState();
    return newPage;
  }

  deletePage(pageId, projectId = this.state.activeProjectId) {
    const project = this.state.projects.find(p => p.id === projectId);
    if (!project) return false;

    if (project.pages.length <= 1) {
      return false;
    }

    const deleteIndex = project.pages.findIndex(p => p.id === pageId);
    if (deleteIndex === -1) return false;

    project.pages.splice(deleteIndex, 1);

    // Re-index remaining page numbers
    project.pages.forEach((page, idx) => {
      page.pageNumber = idx + 1;
      page.title = `Page ${idx + 1}`;
    });

    project.updatedAt = Date.now();

    // If active page was deleted, select adjacent page
    if (this.state.activePageId === pageId) {
      const nextIndex = Math.min(deleteIndex, project.pages.length - 1);
      this.state.activePageId = project.pages[nextIndex].id;
    }

    this.saveState();
    return true;
  }

  setActivePage(pageId) {
    const project = this.getActiveProject();
    if (!project) return;
    const exists = project.pages.some(p => p.id === pageId);
    if (exists) {
      this.state.activePageId = pageId;
      this.saveState();
    }
  }
}

export const store = new Store();
