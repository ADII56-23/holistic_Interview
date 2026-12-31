import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import axios from 'axios';
import { apiUrl } from '../config/api';
import { getAuthHeaders, getUserStorageScope } from '../utils/userStorage';
import {
  Terminal as TerminalIcon,
  Send,
  Play,
  Bot,
  Settings,
  ChevronDown,
  FileCode,
  FilePlus,
  Search,
  History,
  Files,
  Sun,
  Moon,
  Save,
  Share2,
  Download,
  Trash2,
  Plus,
  X,
  Check,
  Loader2,
  ArrowLeft,
  ArrowRightLeft,
  Copy,
  RotateCcw,
  Bug,
  Zap,
  MessageSquare,
} from 'lucide-react';
import LanguagePickerModal, { type LanguageOption } from './LanguagePickerModal';

interface CodingCopilotProps {
  onBack: () => void;
  role: string;
}

type SupportedLanguage =
  | 'python'
  | 'java'
  | 'c'
  | 'cpp'
  | 'javascript'
  | 'lua'
  | 'php'
  | 'csharp'
  | 'typescript'
  | 'go'
  | 'rust'
  | 'ruby'
  | 'kotlin'
  | 'swift'
  | 'bash'
  | 'perl'
  | 'scala'
  | 'r'
  | 'html'
  | 'css'
  | 'sql';

interface IDEFile {
  id: string;
  name: string;
  content: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface LanguageMeta extends LanguageOption {
  id: SupportedLanguage;
  color: string;
}

const LANGUAGES: LanguageMeta[] = [
  {
    id: 'python',
    label: 'Python',
    ext: 'py',
    monaco: 'python',
    badge: 'PY',
    color: 'text-sky-400',
    accentBg: 'bg-sky-500/15',
    accentText: 'text-sky-400',
    category: 'programming',
    featured: true,
    defaultFile: 'main.py',
    defaultCode: 'print("Hello, World!")\n',
  },
  {
    id: 'java',
    label: 'Java',
    ext: 'java',
    monaco: 'java',
    badge: 'JV',
    color: 'text-orange-400',
    accentBg: 'bg-orange-500/15',
    accentText: 'text-orange-400',
    category: 'programming',
    featured: true,
    defaultFile: 'Main.java',
    defaultCode:
      'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n',
  },
  {
    id: 'c',
    label: 'C',
    ext: 'c',
    monaco: 'c',
    badge: 'C',
    color: 'text-slate-300',
    accentBg: 'bg-blue-500/15',
    accentText: 'text-blue-400',
    category: 'programming',
    featured: true,
    defaultFile: 'main.c',
    defaultCode:
      '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}\n',
  },
  {
    id: 'cpp',
    label: 'C++',
    ext: 'cpp',
    monaco: 'cpp',
    badge: 'C++',
    color: 'text-indigo-400',
    accentBg: 'bg-indigo-500/15',
    accentText: 'text-indigo-400',
    category: 'programming',
    featured: true,
    defaultFile: 'main.cpp',
    defaultCode:
      '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, World!" << endl;\n    return 0;\n}\n',
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    ext: 'js',
    monaco: 'javascript',
    badge: 'JS',
    color: 'text-amber-400',
    accentBg: 'bg-amber-500/15',
    accentText: 'text-amber-400',
    category: 'programming',
    featured: true,
    defaultFile: 'index.js',
    defaultCode: 'console.log("Hello, World!");\n',
  },
  {
    id: 'lua',
    label: 'Lua',
    ext: 'lua',
    monaco: 'lua',
    badge: 'LUA',
    color: 'text-blue-300',
    accentBg: 'bg-blue-900/30',
    accentText: 'text-blue-300',
    category: 'programming',
    featured: true,
    defaultFile: 'main.lua',
    defaultCode: 'print("Hello, World!")\n',
  },
  {
    id: 'php',
    label: 'PHP',
    ext: 'php',
    monaco: 'php',
    badge: 'PHP',
    color: 'text-violet-400',
    accentBg: 'bg-violet-500/15',
    accentText: 'text-violet-300',
    category: 'programming',
    featured: true,
    defaultFile: 'index.php',
    defaultCode: '<?php\necho "Hello, World!\\n";\n',
  },
  {
    id: 'csharp',
    label: 'C#',
    ext: 'cs',
    monaco: 'csharp',
    badge: 'C#',
    color: 'text-purple-400',
    accentBg: 'bg-purple-500/15',
    accentText: 'text-purple-400',
    category: 'programming',
    featured: true,
    defaultFile: 'Main.cs',
    defaultCode:
      'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, World!");\n    }\n}\n',
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    ext: 'ts',
    monaco: 'typescript',
    badge: 'TS',
    color: 'text-blue-400',
    accentBg: 'bg-blue-500/15',
    accentText: 'text-blue-400',
    category: 'programming',
    featured: true,
    defaultFile: 'index.ts',
    defaultCode: 'const greeting: string = "Hello, World!";\nconsole.log(greeting);\n',
  },
  {
    id: 'go',
    label: 'Go',
    ext: 'go',
    monaco: 'go',
    badge: 'GO',
    color: 'text-cyan-400',
    accentBg: 'bg-cyan-500/15',
    accentText: 'text-cyan-400',
    category: 'programming',
    featured: true,
    defaultFile: 'main.go',
    defaultCode:
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, World!")\n}\n',
  },
  {
    id: 'rust',
    label: 'Rust',
    ext: 'rs',
    monaco: 'rust',
    badge: 'RS',
    color: 'text-orange-300',
    accentBg: 'bg-orange-500/15',
    accentText: 'text-orange-300',
    category: 'programming',
    featured: true,
    defaultFile: 'main.rs',
    defaultCode: 'fn main() {\n    println!("Hello, World!");\n}\n',
  },
  {
    id: 'ruby',
    label: 'Ruby',
    ext: 'rb',
    monaco: 'ruby',
    badge: 'RB',
    color: 'text-rose-400',
    accentBg: 'bg-rose-500/15',
    accentText: 'text-rose-400',
    category: 'programming',
    featured: true,
    defaultFile: 'main.rb',
    defaultCode: 'puts "Hello, World!"\n',
  },
  {
    id: 'kotlin',
    label: 'Kotlin',
    ext: 'kt',
    monaco: 'kotlin',
    badge: 'KT',
    color: 'text-fuchsia-400',
    accentBg: 'bg-fuchsia-500/15',
    accentText: 'text-fuchsia-400',
    category: 'programming',
    defaultFile: 'Main.kt',
    defaultCode: 'fun main() {\n    println("Hello, World!")\n}\n',
  },
  {
    id: 'swift',
    label: 'Swift',
    ext: 'swift',
    monaco: 'swift',
    badge: 'SW',
    color: 'text-orange-400',
    accentBg: 'bg-orange-500/15',
    accentText: 'text-orange-400',
    category: 'programming',
    defaultFile: 'main.swift',
    defaultCode: 'print("Hello, World!")\n',
  },
  {
    id: 'bash',
    label: 'Bash',
    ext: 'sh',
    monaco: 'shell',
    badge: 'SH',
    color: 'text-emerald-400',
    accentBg: 'bg-emerald-500/15',
    accentText: 'text-emerald-400',
    category: 'programming',
    defaultFile: 'script.sh',
    defaultCode: 'echo "Hello, World!"\n',
  },
  {
    id: 'perl',
    label: 'Perl',
    ext: 'pl',
    monaco: 'perl',
    badge: 'PL',
    color: 'text-sky-300',
    accentBg: 'bg-sky-500/15',
    accentText: 'text-sky-300',
    category: 'programming',
    defaultFile: 'main.pl',
    defaultCode: 'print "Hello, World!\\n";\n',
  },
  {
    id: 'scala',
    label: 'Scala',
    ext: 'scala',
    monaco: 'scala',
    badge: 'SC',
    color: 'text-red-400',
    accentBg: 'bg-red-500/15',
    accentText: 'text-red-400',
    category: 'programming',
    defaultFile: 'Main.scala',
    defaultCode: '@main def hello(): Unit = println("Hello, World!")\n',
  },
  {
    id: 'r',
    label: 'R',
    ext: 'r',
    monaco: 'r',
    badge: 'R',
    color: 'text-blue-300',
    accentBg: 'bg-blue-500/15',
    accentText: 'text-blue-300',
    category: 'programming',
    defaultFile: 'main.r',
    defaultCode: 'print("Hello, World!")\n',
  },
  {
    id: 'html',
    label: 'HTML',
    ext: 'html',
    monaco: 'html',
    badge: '5',
    color: 'text-orange-500',
    accentBg: 'bg-orange-500/15',
    accentText: 'text-orange-400',
    category: 'web',
    defaultFile: 'index.html',
    defaultCode:
      '<!DOCTYPE html>\n<html>\n<head>\n  <style>\n    body { font-family: sans-serif; padding: 2rem; text-align: center; }\n    h1 { color: #2563eb; }\n  </style>\n</head>\n<body>\n  <h1>Hello, World!</h1>\n  <p>Edit HTML/CSS and click Run to preview.</p>\n</body>\n</html>\n',
  },
  {
    id: 'css',
    label: 'CSS',
    ext: 'css',
    monaco: 'css',
    badge: 'CSS',
    color: 'text-sky-400',
    accentBg: 'bg-sky-500/15',
    accentText: 'text-sky-400',
    category: 'web',
    defaultFile: 'styles.css',
    defaultCode:
      'body {\n  font-family: sans-serif;\n  display: grid;\n  place-items: center;\n  min-height: 80vh;\n  background: #f8fafc;\n}\n\n.card {\n  padding: 24px 32px;\n  border-radius: 16px;\n  background: white;\n  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);\n}\n',
  },
  {
    id: 'sql',
    label: 'SQL',
    ext: 'sql',
    monaco: 'sql',
    badge: 'SQL',
    color: 'text-teal-400',
    accentBg: 'bg-teal-500/15',
    accentText: 'text-teal-400',
    category: 'web',
    defaultFile: 'query.sql',
    defaultCode:
      'CREATE TABLE users (id INTEGER, name TEXT);\nINSERT INTO users VALUES (1, \'Aditya\'), (2, \'Maya\');\nSELECT * FROM users;\n',
  },
];

const STORAGE_KEY_PREFIX = 'firstinterview_ide_v3_';
const LAST_LANGUAGE_KEY = 'firstinterview_ide_last_language';
const AUTOSAVE_KEY = 'firstinterview_ide_autosave';

function getScopedIdeKey(baseKey: string): string {
  const scope = getUserStorageScope();
  return scope ? `${baseKey}_${scope}` : '';
}

function getInitialLanguage(): SupportedLanguage {
  try {
    const key = getScopedIdeKey(LAST_LANGUAGE_KEY);
    if (!key) return 'python';
    const saved = localStorage.getItem(key);
    if (saved && LANGUAGES.some((l) => l.id === saved)) {
      return saved as SupportedLanguage;
    }
  } catch {
    // ignore storage errors
  }
  return 'python';
}

function loadFilesForLanguage(lang: SupportedLanguage): IDEFile[] {
  const meta = LANGUAGES.find((l) => l.id === lang) || LANGUAGES[0];
  try {
    const key = getScopedIdeKey(`${STORAGE_KEY_PREFIX}${lang}`);
    if (!key) return [{ id: 'file-1', name: meta.defaultFile, content: meta.defaultCode }];
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid JSON
  }
  return [{ id: 'file-1', name: meta.defaultFile, content: meta.defaultCode }];
}

function detectMonacoLang(filename: string, fallback: SupportedLanguage): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  const matched = LANGUAGES.find((l) => l.ext === ext);
  return matched ? matched.monaco : fallback;
}

function extractCodeBlocks(text: string): { type: 'text' | 'code'; content: string }[] {
  const parts: { type: 'text' | 'code'; content: string }[] = [];
  const regex = /```[\w+-]*\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: text.slice(lastIdx, match.index) });
    }
    parts.push({ type: 'code', content: match[1].trim() });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < text.length) {
    parts.push({ type: 'text', content: text.slice(lastIdx) });
  }
  return parts;
}

const CodingCopilot: React.FC<CodingCopilotProps> = ({ onBack, role }) => {
  const [language, setLanguage] = useState<SupportedLanguage>(() => getInitialLanguage());
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showSaveMenu, setShowSaveMenu] = useState(false);

  const [files, setFiles] = useState<IDEFile[]>(() => loadFilesForLanguage(language));
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => files.map((f) => f.id));
  const [activeFileId, setActiveFileId] = useState<string>(() => files[0]?.id || 'file-1');
  const [autoSave, setAutoSave] = useState<boolean>(() => {
    try {
      const key = getScopedIdeKey(AUTOSAVE_KEY);
      return key ? localStorage.getItem(key) === 'true' : false;
    } catch {
      return false;
    }
  });
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('');

  const [isDark, setIsDark] = useState(true);
  const [leftPanel, setLeftPanel] = useState<'explorer' | 'search' | 'settings' | null>('explorer');
  const [rightTab, setRightTab] = useState<'console' | 'io' | 'ai'>('console');
  const [searchQuery, setSearchQuery] = useState('');

  const [fontSize, setFontSize] = useState(15);
  const [wordWrap, setWordWrap] = useState<'on' | 'off'>('off');
  const [showMinimap, setShowMinimap] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });

  // Execution state
  const [stdin, setStdin] = useState('');
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [hasRun, setHasRun] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [execTimeMs, setExecTimeMs] = useState<number | null>(null);
  const [execEngine, setExecEngine] = useState('');
  const [execStatus, setExecStatus] = useState<'idle' | 'running' | 'success' | 'error'>('idle');

  // Toast feedback
  const [toast, setToast] = useState('');
  const [availableRuntimes, setAvailableRuntimes] = useState<string[] | undefined>(undefined);

  useEffect(() => {
    fetch(apiUrl('/api/v1/ide/runtimes'), { headers: getAuthHeaders() })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.available)) {
          setAvailableRuntimes(data.available);
        }
      })
      .catch(() => {
        setAvailableRuntimes(['javascript', 'html', 'css']);
      });
  }, []);

  // AI Agent Chat
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Hi! I'm Ava, your AI Coding Assistant for your ${role} interview. Ask me to explain code, debug errors, optimize complexity, or write solutions.`,
      timestamp: new Date(),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const saveMenuRef = useRef<HTMLDivElement>(null);

  const currentLang = LANGUAGES.find((l) => l.id === language) || LANGUAGES[0];
  const activeFile = files.find((f) => f.id === activeFileId) || files[0];

  const filesRef = useRef<IDEFile[]>(files);
  filesRef.current = files;
  const languageRef = useRef<SupportedLanguage>(language);
  languageRef.current = language;
  const activeFileIdRef = useRef<string>(activeFile?.id || activeFileId);
  activeFileIdRef.current = activeFile?.id || activeFileId;
  const autoSaveRef = useRef<boolean>(autoSave);
  autoSaveRef.current = autoSave;

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  }, []);

  const persistWorkspace = useCallback((lang: SupportedLanguage, workspaceFiles: IDEFile[]) => {
    try {
      const key = getScopedIdeKey(`${STORAGE_KEY_PREFIX}${lang}`);
      if (!key) return false;
      localStorage.setItem(key, JSON.stringify(workspaceFiles));
      const now = new Date();
      setLastSavedLabel(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Keep selected language remembered per user across visits
  useEffect(() => {
    try {
      const key = getScopedIdeKey(LAST_LANGUAGE_KEY);
      if (key) localStorage.setItem(key, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Auto-save debounced when files or language change, and flush on unmount
  const isFirstAutoSaveRender = useRef(true);
  useEffect(() => {
    if (isFirstAutoSaveRender.current) {
      isFirstAutoSaveRender.current = false;
      return;
    }
    if (!autoSave) return;
    const timer = window.setTimeout(() => {
      persistWorkspace(languageRef.current, filesRef.current);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [files, language, autoSave, persistWorkspace]);

  useEffect(() => {
    return () => {
      if (autoSaveRef.current) {
        persistWorkspace(languageRef.current, filesRef.current);
      }
    };
  }, [persistWorkspace]);

  useEffect(() => {
    if (!showSaveMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (saveMenuRef.current && !saveMenuRef.current.contains(e.target as Node)) {
        setShowSaveMenu(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [showSaveMenu]);

  // Sync Monaco model only on file tab / language switch so user typing/deletions never fight React state
  useEffect(() => {
    const model = editorRef.current?.getModel?.();
    if (!model) return;
    const targetFile = filesRef.current.find((f) => f.id === activeFile?.id);
    if (targetFile && model.getValue() !== targetFile.content) {
      model.setValue(targetFile.content);
    }
  }, [activeFile?.id, language]);

  const switchLanguage = (nextLang: SupportedLanguage) => {
    if (autoSaveRef.current) {
      persistWorkspace(languageRef.current, filesRef.current);
    }

    try {
      const key = getScopedIdeKey(LAST_LANGUAGE_KEY);
      if (key) localStorage.setItem(key, nextLang);
    } catch {
      // ignore
    }

    setLanguage(nextLang);
    setShowLangMenu(false);
    setHasRun(false);
    setStdout('');
    setStderr('');
    setExecStatus('idle');

    const loadedFiles = loadFilesForLanguage(nextLang);
    setFiles(loadedFiles);
    setOpenTabIds(loadedFiles.map((f) => f.id));
    setActiveFileId(loadedFiles[0].id);
  };

  const handleEditorChange = useCallback((val: string | undefined) => {
    const nextContent = val ?? '';
    const targetId = activeFileIdRef.current;
    if (!targetId) return;
    setFiles((prev) =>
      prev.map((f) => (f.id === targetId && f.content !== nextContent ? { ...f, content: nextContent } : f))
    );
  }, []);

  const replaceActiveFileContent = useCallback((content: string) => {
    const targetId = activeFileIdRef.current;
    if (!targetId) return;
    setFiles((prev) => prev.map((f) => (f.id === targetId ? { ...f, content } : f)));
    const model = editorRef.current?.getModel?.();
    if (model && model.getValue() !== content) {
      model.setValue(content);
    }
  }, []);

  const createNewFile = () => {
    const name = window.prompt('New file name:', `helper.${currentLang.ext}`);
    if (!name || !name.trim()) return;
    const cleanName = name.trim();
    const newFile: IDEFile = {
      id: `file-${Date.now()}`,
      name: cleanName,
      content: '',
    };
    setFiles((prev) => [...prev, newFile]);
    setOpenTabIds((prev) => [...prev, newFile.id]);
    setActiveFileId(newFile.id);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (openTabIds.length === 1) return;
    const remaining = openTabIds.filter((tid) => tid !== id);
    setOpenTabIds(remaining);
    if (activeFileId === id) {
      setActiveFileId(remaining[remaining.length - 1]);
    }
  };

  const deleteFile = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (files.length === 1) return;
    if (monacoRef.current) {
      const uri = monacoRef.current.Uri.parse(`${language}/${id}`);
      monacoRef.current.editor.getModel(uri)?.dispose();
    }
    const remaining = files.filter((f) => f.id !== id);
    setFiles(remaining);
    setOpenTabIds((prev) => prev.filter((tid) => tid !== id));
    if (activeFileId === id) {
      setActiveFileId(remaining[0].id);
    }
  };

  const saveWorkspace = useCallback(() => {
    if (persistWorkspace(languageRef.current, filesRef.current)) {
      notify('Workspace saved');
    } else {
      notify('Could not save workspace');
    }
  }, [notify, persistWorkspace]);

  const toggleAutoSave = (checked: boolean) => {
    setAutoSave(checked);
    try {
      const key = getScopedIdeKey(AUTOSAVE_KEY);
      if (key) localStorage.setItem(key, String(checked));
    } catch {
      // ignore
    }
    if (checked) {
      persistWorkspace(languageRef.current, filesRef.current);
      notify('Auto Save enabled');
    } else {
      notify('Auto Save disabled');
    }
  };

  const downloadActiveFile = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded ${activeFile.name}`);
  };

  const copyCode = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      notify('Code copied');
    } catch {
      notify('Copy failed');
    }
  };

  const resetStarterCode = () => {
    if (!activeFile) return;
    replaceActiveFileContent(currentLang.defaultCode);
    setHasRun(false);
    setStdout('');
    setStderr('');
    setExecStatus('idle');
    notify('Reset to starter code');
  };

  const runCode = useCallback(async () => {
    if (!activeFile || isRunning) return;
    setIsRunning(true);
    setExecStatus('running');
    setHasRun(true);
    setStdout('');
    setStderr('');
    setExecTimeMs(null);
    if (rightTab === 'ai') {
      setRightTab('console');
    }

    // Live browser preview for HTML & CSS
    if (language === 'html' || language === 'css') {
      setExecTimeMs(1);
      setExecEngine('preview');
      setExecStatus('success');
      setIsRunning(false);
      return;
    }

    try {
      const response = await axios.post(
        apiUrl('/api/v1/ide/execute'),
        {
          language,
          code: activeFile.content,
          stdin,
          filename: activeFile.name,
        },
        { headers: getAuthHeaders() }
      );

      const data = response.data || {};
      const out = data.stdout || '';
      const err = data.stderr || '';
      setStdout(out);
      setStderr(err);
      setExecTimeMs(typeof data.execution_time_ms === 'number' ? data.execution_time_ms : null);
      setExecEngine(data.engine || '');
      setExecStatus(err || (data.exit_code && data.exit_code !== 0) ? 'error' : 'success');
    } catch {
      // Browser sandbox fallback for JavaScript if backend is offline
      if (language === 'javascript') {
        const logs: string[] = [];
        const start = performance.now();
        try {
          const fakeConsole = {
            log: (...args: any[]) => logs.push(args.map(String).join(' ')),
            error: (...args: any[]) => logs.push(`ERROR: ${args.map(String).join(' ')}`),
            warn: (...args: any[]) => logs.push(`WARN: ${args.map(String).join(' ')}`),
          };
          const fn = new Function('console', activeFile.content);
          fn(fakeConsole);
          setStdout(logs.join('\n'));
          setExecTimeMs(Math.round(performance.now() - start));
          setExecEngine('browser');
          setExecStatus('success');
        } catch (err: any) {
          setStderr(err?.message || String(err));
          setExecEngine('browser');
          setExecStatus('error');
        }
      } else {
        setStderr('Could not reach the backend execution service. Make sure the backend is running.');
        setExecStatus('error');
      }
    } finally {
      setIsRunning(false);
    }
  }, [activeFile, isRunning, language, rightTab, stdin]);

  // Ctrl+Enter / Cmd+Enter runs active file, Ctrl+S / Cmd+S saves
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void runCode();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveWorkspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [runCode, saveWorkspace]);

  const sendAIMessage = async (overridePrompt?: string) => {
    const prompt = (overridePrompt ?? chatInput).trim();
    if (!prompt || isTyping) return;

    const userMsg: Message = { role: 'user', content: prompt, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    if (!overridePrompt) setChatInput('');
    setIsTyping(true);
    setRightTab('ai');

    const contextPrompt = stderr
      ? `${prompt}\n\n[Latest console error]:\n${stderr.slice(0, 600)}`
      : prompt;

    try {
      const response = await axios.post(
        apiUrl('/api/v1/ide/chat'),
        {
          role,
          language: currentLang.label,
          code: activeFile?.content || '',
          chat_input: contextPrompt,
          history: messages.slice(1).map((m) => ({ role: m.role, content: m.content })),
        },
        { headers: getAuthHeaders() }
      );
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.data.response || 'No response received.',
          timestamp: new Date(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "I couldn't reach the backend AI service. Make sure the backend server is running.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  // Search matches across files
  const searchMatches = searchQuery.trim()
    ? files.flatMap((file) =>
        file.content
          .split('\n')
          .map((line, idx) => ({ file, line: line.trim(), lineNumber: idx + 1 }))
          .filter((entry) => entry.line.toLowerCase().includes(searchQuery.trim().toLowerCase()))
      )
    : [];

  // Theme tokens matching OneCompiler's clean dark/light IDE palette
  const bgMain = isDark ? 'bg-[#0b0d10] text-slate-200' : 'bg-[#f8fafc] text-slate-900';
  const bgBar = isDark ? 'bg-[#12151a] border-[#232830]' : 'bg-white border-slate-200';
  const bgPanel = isDark ? 'bg-[#0f1216] border-[#232830]' : 'bg-slate-50 border-slate-200';
  const bgRail = isDark ? 'bg-[#12151a] border-[#232830]' : 'bg-slate-100 border-slate-200';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const hoverItem = isDark ? 'hover:bg-white/5' : 'hover:bg-slate-200/60';
  const borderCol = isDark ? 'border-[#232830]' : 'border-slate-200';

  return (
    <div className={`ide-workspace flex flex-col min-h-screen lg:h-screen lg:overflow-hidden font-sans ${bgMain}`}>
      {/* TOP TOOLBAR (OneCompiler Style) */}
      <header className={`h-14 px-2 sm:px-4 border-b flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-40 ${bgBar}`}>
        {/* Left: Back + Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            title="Exit IDE"
            className={`p-1.5 rounded-lg transition-colors ${textMuted} ${hoverItem}`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-md bg-slate-900 border border-white/15 flex items-center justify-center shrink-0">
              <span className="text-white text-sm font-bold font-serif">1</span>
            </div>
            <span className="text-[15px] font-bold tracking-tight truncate hidden sm:inline">
              FirstInterview IDE
            </span>
          </div>
        </div>

        {/* Center: AI pill, Language Dropdown, Run Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setRightTab('ai')}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-semibold transition-colors shrink-0 ${
              rightTab === 'ai'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30'
            }`}
          >
            <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Ava</span>
          </button>

          {/* Language Selector (opens OneCompiler-style modal) */}
          <button
            type="button"
            onClick={() => setShowLangMenu(true)}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-[13px] font-semibold transition-colors max-w-[110px] sm:max-w-none"
          >
            <span className="truncate">{currentLang.label}</span>
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          </button>

          {/* Run Button */}
          <button
            type="button"
            onClick={() => void runCode()}
            disabled={isRunning}
            title="Run Code (Ctrl + Enter)"
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 rounded-md text-xs sm:text-[13px] font-bold text-white transition-all active:scale-95 shrink-0 ${
              isRunning
                ? 'bg-rose-500/60 cursor-wait'
                : 'bg-rose-600 hover:bg-rose-500 shadow-sm shadow-rose-600/30'
            }`}
          >
            {isRunning ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isRunning ? 'Running' : 'Run'}</span>
          </button>
        </div>

        {/* Right: Theme, Save, Download, Share */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {toast && (
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-semibold mr-1">
              <Check className="w-3 h-3" /> {toast}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            title={isDark ? 'Switch to Light theme' : 'Switch to Dark theme'}
            className={`p-1.5 rounded-lg transition-colors ${textMuted} ${hoverItem}`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <div ref={saveMenuRef} className="relative flex items-center">
            <div className={`inline-flex items-center rounded-lg border overflow-hidden ${borderCol}`}>
              <button
                type="button"
                onClick={saveWorkspace}
                title="Save workspace (Ctrl+S)"
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[13px] font-semibold transition-colors ${hoverItem}`}
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Save</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSaveMenu((prev) => !prev)}
                title="Saving options"
                aria-label="Saving options"
                className={`px-1.5 py-1.5 border-l transition-colors ${borderCol} ${textMuted} ${hoverItem}`}
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {showSaveMenu && (
              <div
                className={`absolute right-0 top-full mt-1.5 w-52 rounded-xl border shadow-xl p-1.5 z-50 ${
                  isDark ? 'bg-[#12151a] border-[#232830] text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    saveWorkspace();
                    setShowSaveMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${hoverItem}`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Save className="w-3.5 h-3.5" />
                    Save now
                  </span>
                  <span className={`text-[11px] font-mono ${textMuted}`}>Ctrl+S</span>
                </button>
                <div className={`my-1 border-t ${borderCol}`} />
                <label
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] cursor-pointer select-none transition-colors ${hoverItem}`}
                >
                  <span className="font-medium">Auto Save</span>
                  <input
                    type="checkbox"
                    checked={autoSave}
                    onChange={(e) => toggleAutoSave(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-500 rounded cursor-pointer"
                  />
                </label>
                {lastSavedLabel && (
                  <div className={`px-2.5 pt-1 pb-0.5 text-[11px] ${textMuted}`}>
                    Last saved at {lastSavedLabel}
                  </div>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={downloadActiveFile}
            title="Download active file"
            className={`hidden sm:inline-flex p-1.5 rounded-lg transition-colors ${textMuted} ${hoverItem}`}
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={copyCode}
            title="Copy code"
            className={`hidden sm:inline-flex p-1.5 rounded-lg transition-colors ${textMuted} ${hoverItem}`}
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Far-Left Icon Rail */}
        <aside className={`w-11 border-r flex flex-col items-center justify-between py-2 shrink-0 ${bgRail}`}>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setLeftPanel((p) => (p === 'explorer' ? null : 'explorer'))}
              title="Explorer"
              className={`p-2 rounded-lg transition-colors ${
                leftPanel === 'explorer'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-white text-slate-900 shadow-sm'
                  : textMuted
              }`}
            >
              <Files className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLeftPanel((p) => (p === 'search' ? null : 'search'))}
              title="Search in files"
              className={`p-2 rounded-lg transition-colors ${
                leftPanel === 'search'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-white text-slate-900 shadow-sm'
                  : textMuted
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={resetStarterCode}
              title="Reset starter code"
              className={`p-2 rounded-lg transition-colors ${textMuted} ${hoverItem}`}
            >
              <History className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLeftPanel((p) => (p === 'settings' ? null : 'settings'))}
              title="Editor settings"
              className={`p-2 rounded-lg transition-colors ${
                leftPanel === 'settings'
                  ? isDark
                    ? 'bg-white/10 text-white'
                    : 'bg-white text-slate-900 shadow-sm'
                  : textMuted
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Collapsible Left Sidebar (Explorer / Search / Settings) */}
        {leftPanel && (
          <aside className={`hidden md:flex w-52 border-r flex-col shrink-0 ${bgPanel}`}>
            {leftPanel === 'explorer' && (
              <>
                <div className={`h-9 px-3 border-b flex items-center justify-between ${borderCol}`}>
                  <span className={`text-[11px] font-bold tracking-widest uppercase ${textMuted}`}>
                    Explorer
                  </span>
                  <button
                    type="button"
                    onClick={createNewFile}
                    title="New file"
                    className={`p-1 rounded ${textMuted} ${hoverItem}`}
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-1.5 space-y-0.5 overflow-y-auto flex-1">
                  {files.map((file) => {
                    const isActive = file.id === activeFile?.id;
                    return (
                      <div
                        key={file.id}
                        onClick={() => {
                          setActiveFileId(file.id);
                          if (!openTabIds.includes(file.id)) {
                            setOpenTabIds((prev) => [...prev, file.id]);
                          }
                        }}
                        className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-md cursor-pointer text-[13px] transition-colors ${
                          isActive
                            ? isDark
                              ? 'bg-white/10 text-white font-semibold'
                              : 'bg-indigo-50 text-indigo-700 font-semibold'
                            : `${textMuted} ${hoverItem}`
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileCode className={`w-3.5 h-3.5 shrink-0 ${currentLang.color}`} />
                          <span className="truncate">{file.name}</span>
                        </div>
                        {files.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => deleteFile(e, file.id)}
                            title="Delete file"
                            className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-rose-400 transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {leftPanel === 'search' && (
              <div className="flex flex-col h-full">
                <div className={`h-9 px-3 border-b flex items-center ${borderCol}`}>
                  <span className={`text-[11px] font-bold tracking-widest uppercase ${textMuted}`}>
                    Search
                  </span>
                </div>
                <div className="p-2.5 space-y-2 overflow-y-auto flex-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find in files..."
                    className={`w-full px-2.5 py-1.5 rounded-md border text-[13px] focus:outline-none focus:border-indigo-500 ${
                      isDark
                        ? 'bg-[#0b0d10] border-[#232830] text-slate-200'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  />
                  {searchQuery.trim() && (
                    <div className="space-y-1">
                      {searchMatches.length === 0 ? (
                        <p className={`text-[11px] px-1 ${textMuted}`}>No matches found.</p>
                      ) : (
                        searchMatches.map((m, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setActiveFileId(m.file.id);
                              if (!openTabIds.includes(m.file.id)) {
                                setOpenTabIds((prev) => [...prev, m.file.id]);
                              }
                            }}
                            className={`w-full text-left px-2 py-1.5 rounded-md text-[11px] ${hoverItem}`}
                          >
                            <div className="font-semibold truncate">
                              {m.file.name}:{m.lineNumber}
                            </div>
                            <div className={`truncate font-mono ${textMuted}`}>{m.line}</div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {leftPanel === 'settings' && (
              <div className="flex flex-col h-full">
                <div className={`h-9 px-3 border-b flex items-center ${borderCol}`}>
                  <span className={`text-[11px] font-bold tracking-widest uppercase ${textMuted}`}>
                    Settings
                  </span>
                </div>
                <div className="p-3 space-y-4 text-[13px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className={textMuted}>Font Size</span>
                      <span className="font-mono font-semibold">{fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={20}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className={textMuted}>Word Wrap</span>
                    <input
                      type="checkbox"
                      checked={wordWrap === 'on'}
                      onChange={(e) => setWordWrap(e.target.checked ? 'on' : 'off')}
                      className="accent-indigo-500"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className={textMuted}>Minimap</span>
                    <input
                      type="checkbox"
                      checked={showMinimap}
                      onChange={(e) => setShowMinimap(e.target.checked)}
                      className="accent-indigo-500"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className={textMuted}>Auto Save</span>
                    <input
                      type="checkbox"
                      checked={autoSave}
                      onChange={(e) => toggleAutoSave(e.target.checked)}
                      className="accent-emerald-500"
                    />
                  </label>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Center Editor + Right Output/AI Split */}
        <div className="flex flex-col lg:flex-row flex-1 min-w-0 min-h-0 overflow-hidden">
          {/* Center Code Editor */}
          <main className="flex-1 flex flex-col min-w-0 min-h-[45%] lg:min-h-0">
            {/* Open File Tabs */}
            <div className={`h-9 border-b flex items-center overflow-x-auto shrink-0 ${bgBar}`}>
              {openTabIds.map((id) => {
                const file = files.find((f) => f.id === id);
                if (!file) return null;
                const isActive = file.id === activeFile?.id;
                return (
                  <div
                    key={file.id}
                    onClick={() => setActiveFileId(file.id)}
                    className={`h-full px-3.5 flex items-center gap-2 border-r text-[13px] cursor-pointer shrink-0 transition-colors ${borderCol} ${
                      isActive
                        ? isDark
                          ? 'bg-[#0b0d10] text-white border-t-2 border-t-indigo-500 font-semibold'
                          : 'bg-white text-slate-900 border-t-2 border-t-indigo-500 font-semibold'
                        : `${textMuted} ${hoverItem}`
                    }`}
                  >
                    <FileCode className={`w-3.5 h-3.5 ${currentLang.color}`} />
                    <span>{file.name}</span>
                    {openTabIds.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => closeTab(e, file.id)}
                        className="hover:text-rose-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={createNewFile}
                title="New file"
                className={`h-full px-2.5 flex items-center ${textMuted} ${hoverItem}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Monaco Editor (uncontrolled model value prevents fast backspace/delete from reappearing) */}
            <div className="flex-1 min-h-0 relative">
              <Editor
                height="100%"
                path={`${language}/${activeFile?.id || 'file-1'}`}
                language={detectMonacoLang(activeFile?.name || '', language)}
                theme={isDark ? 'vs-dark' : 'light'}
                defaultValue={activeFile?.content ?? ''}
                onChange={handleEditorChange}
                onMount={(editor, monaco) => {
                  editorRef.current = editor;
                  monacoRef.current = monaco;
                  const model = editor.getModel();
                  const currentFile = filesRef.current.find((f) => f.id === activeFileIdRef.current);
                  if (model && currentFile && model.getValue() !== currentFile.content) {
                    model.setValue(currentFile.content);
                  }
                  editor.onDidChangeCursorPosition((e) => {
                    setCursorPos({ line: e.position.lineNumber, col: e.position.column });
                  });
                }}
                options={{
                  fontSize,
                  wordWrap,
                  fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
                  minimap: { enabled: showMinimap },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  padding: { top: 12 },
                  smoothScrolling: true,
                  cursorBlinking: 'smooth',
                }}
              />
            </div>
          </main>

          {/* Right Panel: Console | I/O | AI Agent */}
          <section className={`w-full lg:w-[390px] xl:w-[430px] border-t lg:border-t-0 lg:border-l flex flex-col shrink-0 h-[45%] lg:h-auto min-h-0 ${bgPanel}`}>
            {/* Right Tabs */}
            <div className={`h-9 border-b flex items-center justify-between pr-2 shrink-0 ${bgBar}`}>
              <div className="flex items-center h-full">
                <button
                  type="button"
                  onClick={() => setRightTab('console')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-[13px] font-medium border-r transition-colors ${borderCol} ${
                    rightTab === 'console'
                      ? isDark
                        ? 'bg-[#0f1216] text-white border-t-2 border-t-indigo-500'
                        : 'bg-slate-50 text-slate-900 border-t-2 border-t-indigo-500'
                      : `${textMuted} ${hoverItem}`
                  }`}
                >
                  <TerminalIcon className="w-3.5 h-3.5" />
                  Console
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('io')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-[13px] font-medium border-r transition-colors ${borderCol} ${
                    rightTab === 'io'
                      ? isDark
                        ? 'bg-[#0f1216] text-white border-t-2 border-t-indigo-500'
                        : 'bg-slate-50 text-slate-900 border-t-2 border-t-indigo-500'
                      : `${textMuted} ${hoverItem}`
                  }`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  I/O
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('ai')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-[13px] font-medium border-r transition-colors ${borderCol} ${
                    rightTab === 'ai'
                      ? isDark
                        ? 'bg-[#0f1216] text-white border-t-2 border-t-emerald-500'
                        : 'bg-slate-50 text-slate-900 border-t-2 border-t-emerald-500'
                      : `${textMuted} ${hoverItem}`
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                  Ava
                </button>
              </div>

              {rightTab === 'console' && hasRun && (
                <button
                  type="button"
                  onClick={() => {
                    setHasRun(false);
                    setStdout('');
                    setStderr('');
                    setExecStatus('idle');
                  }}
                  title="Clear console"
                  className={`p-1 rounded ${textMuted} ${hoverItem}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Tab 1: Console */}
            {rightTab === 'console' && (
              <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 font-mono text-[13px]">
                {!hasRun ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center select-none">
                    <TerminalIcon className={`w-9 h-9 mb-3 opacity-35 ${textMuted}`} />
                    <p className="text-base font-semibold mb-1">Live Console</p>
                    <p className={`text-[13px] ${textMuted}`}>
                      Click <span className="font-semibold text-rose-400">Run</span> or press{' '}
                      <kbd className={`px-1.5 py-0.5 rounded border text-[10px] ${borderCol}`}>
                        Ctrl+Enter
                      </kbd>{' '}
                      to start
                    </p>
                  </div>
                ) : isRunning ? (
                  <div className="flex items-center gap-2 text-amber-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Running {activeFile?.name}...</span>
                  </div>
                ) : language === 'html' || language === 'css' ? (
                  <div className="flex-1 flex flex-col gap-2 min-h-0">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                      <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-400">
                        Live Preview
                      </span>
                      <span className={textMuted}>{activeFile?.name}</span>
                    </div>
                    <iframe
                      title="Live HTML/CSS Preview"
                      sandbox="allow-scripts"
                      srcDoc={
                        language === 'html'
                          ? activeFile?.content || ''
                          : `<!DOCTYPE html><html><head><style>${activeFile?.content || ''}</style></head><body><div class="card"><h2>CSS Preview</h2><p>Edit styles on the left and click Run.</p></div></body></html>`
                      }
                      className="flex-1 w-full min-h-[240px] bg-white rounded-lg border border-slate-200"
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          execStatus === 'error'
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}
                      >
                        {execStatus === 'error' ? 'Error' : 'Success'}
                      </span>
                      <span className={textMuted}>
                        {execTimeMs !== null ? `${execTimeMs} ms` : ''}
                        {execEngine ? ` · ${execEngine}` : ''}
                      </span>
                    </div>

                    {stdout && (
                      <pre className="whitespace-pre-wrap break-words leading-relaxed">{stdout}</pre>
                    )}

                    {stderr && (
                      <div className="space-y-2">
                        <pre className="whitespace-pre-wrap break-words text-rose-400 leading-relaxed">
                          {stderr}
                        </pre>
                        <button
                          type="button"
                          onClick={() => void sendAIMessage('Explain this error and fix my code.')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-sans font-semibold transition-colors"
                        >
                          <Bug className="w-3.5 h-3.5" />
                          Fix with AI Agent
                        </button>
                      </div>
                    )}

                    {!stdout && !stderr && (
                      <p className={`italic ${textMuted}`}>Program finished with no output.</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: I/O */}
            {rightTab === 'io' && (
              <div className="flex-1 flex flex-col gap-4 p-4 min-h-0 overflow-y-auto">
                <div className="flex flex-col gap-1.5">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>
                    Input (STDIN)
                  </label>
                  <textarea
                    rows={5}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder="Enter input passed to your program when clicking Run..."
                    className={`w-full p-3 rounded-lg border font-mono text-[13px] focus:outline-none focus:border-indigo-500 resize-y ${
                      isDark
                        ? 'bg-[#0b0d10] border-[#232830] text-slate-200'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  />
                </div>
                <div className="flex flex-col gap-1.5 flex-1 min-h-0">
                  <label className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>
                    Output (STDOUT / STDERR)
                  </label>
                  <div
                    className={`flex-1 min-h-[120px] p-3 rounded-lg border font-mono text-[13px] overflow-y-auto whitespace-pre-wrap break-words ${
                      isDark
                        ? 'bg-[#0b0d10] border-[#232830]'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {stderr ? (
                      <span className="text-rose-400">{stderr}</span>
                    ) : stdout ? (
                      stdout
                    ) : (
                      <span className={textMuted}>Run your code to see output here.</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: AI Agent */}
            {rightTab === 'ai' && (
              <div className="flex-1 flex flex-col min-h-0">
                {/* Quick Prompt Chips */}
                <div className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto shrink-0 ${borderCol}`}>
                  {[
                    { label: 'Explain', prompt: 'Explain this code step by step.', icon: <MessageSquare className="w-3 h-3" /> },
                    { label: 'Debug', prompt: 'Find any bugs or edge cases in this code.', icon: <Bug className="w-3 h-3" /> },
                    { label: 'Optimize', prompt: 'Optimize time and space complexity of this code.', icon: <Zap className="w-3 h-3" /> },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => void sendAIMessage(chip.prompt)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium shrink-0 transition-colors ${borderCol} ${textMuted} ${hoverItem}`}
                    >
                      {chip.icon}
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Chat Messages */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-indigo-600 text-white'
                            : isDark
                              ? 'bg-[#171b22] border border-[#232830] text-slate-200'
                              : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {extractCodeBlocks(msg.content).map((part, idx) =>
                          part.type === 'code' ? (
                            <div
                              key={idx}
                              className={`my-2 rounded-lg overflow-hidden border ${
                                isDark ? 'border-[#2b313c] bg-[#0b0d10]' : 'border-slate-200 bg-slate-50'
                              }`}
                            >
                              <div className={`px-2.5 py-1 flex items-center justify-between border-b text-[10px] ${borderCol} ${textMuted}`}>
                                <span>Code</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(part.content).catch(() => {});
                                      notify('Snippet copied');
                                    }}
                                    className="inline-flex items-center gap-1 hover:text-white"
                                  >
                                    <Copy className="w-3 h-3" /> Copy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      replaceActiveFileContent(part.content);
                                      notify(`Applied to ${activeFile?.name}`);
                                    }}
                                    className="text-emerald-400 font-semibold hover:underline"
                                  >
                                    Apply
                                  </button>
                                </div>
                              </div>
                              <pre className="p-2.5 text-[11px] font-mono overflow-x-auto whitespace-pre">
                                {part.content}
                              </pre>
                            </div>
                          ) : (
                            <p key={idx} className="whitespace-pre-wrap">
                              {part.content}
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                  {isTyping && (
                    <div className={`flex items-center gap-2 text-xs ${textMuted}`}>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                      <span>Thinking...</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendAIMessage();
                  }}
                  className={`p-2.5 border-t flex items-center gap-2 shrink-0 ${borderCol}`}
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask Ava to write, explain, or debug..."
                    className={`flex-1 h-10 px-3 rounded-lg border text-[13px] focus:outline-none focus:border-emerald-500 ${
                      isDark
                        ? 'bg-[#0b0d10] border-[#232830] text-slate-200 placeholder:text-slate-500'
                        : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || isTyping}
                    className="h-9 w-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition-colors disabled:opacity-40"
                    aria-label="Send message"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* BOTTOM STATUS BAR (OneCompiler Style) */}
      <footer className={`ide-footer h-7 px-3 border-t flex items-center justify-between text-xs shrink-0 select-none ${bgBar} ${textMuted}`}>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                execStatus === 'running'
                  ? 'bg-amber-400 animate-pulse'
                  : execStatus === 'error'
                    ? 'bg-rose-500'
                    : 'bg-emerald-400'
              }`}
            />
            {execStatus === 'running' ? 'Running' : execStatus === 'error' ? 'Error' : 'Ready'}
          </span>
          <button
            type="button"
            onClick={() => setRightTab('console')}
            className="inline-flex items-center gap-1 hover:text-white transition-colors"
          >
            <TerminalIcon className="w-3 h-3" />
            Terminal
          </button>
          <span className="hidden sm:inline font-mono">
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="hover:text-white transition-colors"
          >
            {isDark ? 'Dark' : 'Light'}
          </button>
          <span className="hidden sm:inline">{currentLang.label}</span>
          <span className="font-mono">{fontSize}px</span>
        </div>
      </footer>

      <LanguagePickerModal
        isOpen={showLangMenu}
        selectedId={language}
        languages={LANGUAGES}
        availableIds={availableRuntimes}
        isDark={isDark}
        onSelect={(id) => switchLanguage(id as SupportedLanguage)}
        onClose={() => setShowLangMenu(false)}
      />
    </div>
  );
};

export default CodingCopilot;
