import React, { useState, useRef } from 'react';
import { Resume, Experience, Education, Project, Skill, Certification, Language } from '../../core/types/resume';
import { AiBulletModal } from './AiBulletModal';
import {
  validateDateRange,
  validateEmail,
  validatePhone,
  validateUrl,
} from '../../core/utils/resumeValidators';
import {
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  Sparkles,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Undo2,
} from 'lucide-react';

interface EditorPaneProps {
  resume: Resume;
  onChange: (updated: Resume) => void;
}

export const EditorPane: React.FC<EditorPaneProps> = ({ resume, onChange }) => {
  const [activeTab, setActiveTab] = useState<'info' | 'summary' | 'exp' | 'edu' | 'skills' | 'proj' | 'certs'>('info');
  const [newSkillText, setNewSkillText] = useState('');
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const [lastAiUndo, setLastAiUndo] = useState<{
    kind: 'summary' | 'exp';
    expIndex?: number;
    previousText: string;
    label: string;
  } | null>(null);
  const [bulletModal, setBulletModal] = useState<{
    isOpen: boolean;
    mode: 'bullet' | 'summary';
    expIndex: number;
    originalText: string;
    context: string;
  }>({
    isOpen: false,
    mode: 'bullet',
    expIndex: 0,
    originalText: '',
    context: '',
  });

  const openBulletModal = (idx: number) => {
    const exp = resume.experiences[idx];
    if (!exp || !exp.description.trim()) return;
    setBulletModal({
      isOpen: true,
      mode: 'bullet',
      expIndex: idx,
      originalText: exp.description,
      context: `${exp.position} at ${exp.company}`,
    });
  };

  const openSummaryAiModal = () => {
    if (!resume.summary.summaryText.trim()) return;
    setBulletModal({
      isOpen: true,
      mode: 'summary',
      expIndex: 0,
      originalText: resume.summary.summaryText,
      context: resume.personalInfo.jobTitle || 'Senior Professional',
    });
  };

  const handleApplyAiImprovement = (newText: string) => {
    if (bulletModal.mode === 'summary') {
      setLastAiUndo({
        kind: 'summary',
        previousText: resume.summary.summaryText,
        label: 'Summary AI Rewrite',
      });
      updateSummary(newText);
      return;
    }

    const updated = [...resume.experiences];
    if (updated[bulletModal.expIndex]) {
      setLastAiUndo({
        kind: 'exp',
        expIndex: bulletModal.expIndex,
        previousText: updated[bulletModal.expIndex].description,
        label: `Position #${bulletModal.expIndex + 1} AI Enhancement`,
      });
      updated[bulletModal.expIndex] = {
        ...updated[bulletModal.expIndex],
        description: newText,
      };
      onChange({ ...resume, experiences: updated });
    }
  };

  const handleUndoLastAi = () => {
    if (!lastAiUndo) return;
    if (lastAiUndo.kind === 'summary') {
      updateSummary(lastAiUndo.previousText);
    } else if (lastAiUndo.expIndex !== undefined) {
      const updated = [...resume.experiences];
      if (updated[lastAiUndo.expIndex]) {
        updated[lastAiUndo.expIndex] = {
          ...updated[lastAiUndo.expIndex],
          description: lastAiUndo.previousText,
        };
        onChange({ ...resume, experiences: updated });
      }
    }
    setLastAiUndo(null);
  };

  const updatePersonalInfo = (field: keyof typeof resume.personalInfo, value: string) => {
    onChange({
      ...resume,
      personalInfo: { ...resume.personalInfo, [field]: value },
    });
  };

  const updateSummary = (text: string) => {
    onChange({
      ...resume,
      summary: { summaryText: text },
    });
  };

  // Experience handlers
  const addExperience = () => {
    const newExp: Experience = {
      id: `exp_${Date.now()}`,
      company: '',
      position: '',
      location: '',
      startDate: '',
      endDate: '',
      isCurrent: true,
      description: '• Spearheaded initiatives resulting in measurable business outcomes.',
    };
    onChange({ ...resume, experiences: [newExp, ...resume.experiences] });
  };

  const updateExperience = (index: number, updated: Partial<Experience>) => {
    const list = [...resume.experiences];
    list[index] = { ...list[index], ...updated };
    onChange({ ...resume, experiences: list });
  };

  const removeExperience = (index: number) => {
    const list = resume.experiences.filter((_, i) => i !== index);
    onChange({ ...resume, experiences: list });
  };

  // Education handlers
  const addEducation = () => {
    const newEdu: Education = {
      id: `edu_${Date.now()}`,
      institution: '',
      degree: '',
      fieldOfStudy: '',
      location: '',
      startDate: '',
      endDate: '',
      gpa: '',
    };
    onChange({ ...resume, educationList: [...resume.educationList, newEdu] });
  };

  const updateEducation = (index: number, updated: Partial<Education>) => {
    const list = [...resume.educationList];
    list[index] = { ...list[index], ...updated };
    onChange({ ...resume, educationList: list });
  };

  const removeEducation = (index: number) => {
    const list = resume.educationList.filter((_, i) => i !== index);
    onChange({ ...resume, educationList: list });
  };

  // Projects handlers
  const addProject = () => {
    const newProj: Project = {
      id: `proj_${Date.now()}`,
      name: '',
      role: '',
      description: '',
      technologies: '',
      link: '',
    };
    onChange({ ...resume, projects: [...resume.projects, newProj] });
  };

  const updateProject = (index: number, updated: Partial<Project>) => {
    const list = [...resume.projects];
    list[index] = { ...list[index], ...updated };
    onChange({ ...resume, projects: list });
  };

  const removeProject = (index: number) => {
    const list = resume.projects.filter((_, i) => i !== index);
    onChange({ ...resume, projects: list });
  };

  // Skills handlers
  const addSkill = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || resume.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;
    const newSkill: Skill = {
      id: `sk_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      name: trimmed,
      level: 'Advanced',
    };
    onChange({ ...resume, skills: [...resume.skills, newSkill] });
    setNewSkillText('');
  };

  const removeSkill = (id: string) => {
    onChange({ ...resume, skills: resume.skills.filter((s) => s.id !== id) });
  };

  // Certifications & Languages
  const addCertification = () => {
    const newCert: Certification = {
      id: `cert_${Date.now()}`,
      name: '',
      issuingOrganization: '',
      issueDate: '',
      expiryDate: '',
      credentialId: '',
      credentialUrl: '',
    };
    onChange({ ...resume, certifications: [...resume.certifications, newCert] });
  };

  const updateCertification = (index: number, updated: Partial<Certification>) => {
    const list = [...resume.certifications];
    list[index] = { ...list[index], ...updated };
    onChange({ ...resume, certifications: list });
  };

  const removeCertification = (index: number) => {
    onChange({ ...resume, certifications: resume.certifications.filter((_, i) => i !== index) });
  };

  const addLanguage = () => {
    const newLang: Language = {
      id: `lang_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: 'Telugu',
      proficiency: 'Native',
    };
    onChange({ ...resume, languages: [...resume.languages, newLang] });
  };

  const LANGUAGE_OPTIONS = [
    'English',
    'Telugu',
    'Hindi',
    'Tamil',
    'Kannada',
    'Malayalam',
    'Marathi',
    'Bengali',
    'Gujarati',
    'Punjabi',
    'Urdu',
    'Spanish',
    'French',
    'German',
    'Italian',
    'Portuguese',
    'Arabic',
    'Mandarin',
    'Japanese',
    'Korean',
    'Russian',
  ];

  const updateLanguage = (id: string, updated: Partial<Language>) => {
    onChange({
      ...resume,
      languages: resume.languages.map((l) => (l.id === id ? { ...l, ...updated } : l)),
    });
  };

  const removeLanguage = (id: string) => {
    onChange({ ...resume, languages: resume.languages.filter((l) => l.id !== id) });
  };

  interface NavItem {
    id: 'info' | 'summary' | 'exp' | 'skills' | 'edu' | 'proj' | 'certs';
    label: string;
    icon: any;
    count?: number;
  }

  const navItems: NavItem[] = [
    { id: 'info', label: 'Contact', icon: User },
    { id: 'summary', label: 'Summary', icon: Sparkles },
    { id: 'exp', label: 'Experience', icon: Briefcase, count: resume.experiences.length },
    { id: 'skills', label: 'Skills', icon: Wrench, count: resume.skills.length },
    { id: 'edu', label: 'Education', icon: GraduationCap, count: resume.educationList.length },
    { id: 'proj', label: 'Projects', icon: FolderGit2, count: resume.projects.length },
    { id: 'certs', label: 'Certs & More', icon: Award },
  ];

  const currentTabIndex = navItems.findIndex((item) => item.id === activeTab);
  const prevTab = currentTabIndex > 0 ? navItems[currentTabIndex - 1] : null;
  const nextTab = currentTabIndex < navItems.length - 1 ? navItems[currentTabIndex + 1] : null;

  const handleSelectTab = (tabId: NavItem['id']) => {
    setActiveTab(tabId);
    contentScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-800 text-slate-100">
      {/* Navigation Bar */}
      <div className="flex items-center overflow-x-auto no-scrollbar border-b border-slate-800 bg-slate-950/40 px-3 py-2 gap-1 shrink-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-800 text-slate-300'}`}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Editor Content Area */}
      <div ref={contentScrollRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {/* Contact Info Tab */}
        {activeTab === 'info' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Personal Contact Details</h2>
              <p className="text-xs text-slate-400">Accurate contact information is essential for ATS candidate parsing</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Legal Name</label>
                <input
                  type="text"
                  value={resume.personalInfo.fullName}
                  onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
                  placeholder="e.g. Alex Vance"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Job Title</label>
                <input
                  type="text"
                  value={resume.personalInfo.jobTitle}
                  onChange={(e) => updatePersonalInfo('jobTitle', e.target.value)}
                  placeholder="e.g. Senior Software Architect"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
                {(() => {
                  const res = validateEmail(resume.personalInfo.email);
                  return (
                    <>
                      <input
                        type="email"
                        value={resume.personalInfo.email}
                        onChange={(e) => updatePersonalInfo('email', e.target.value)}
                        placeholder="e.g. alex@example.com"
                        aria-invalid={!res.valid}
                        className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-slate-100 focus:outline-none ${
                          res.valid
                            ? 'border-slate-800 focus:border-indigo-500'
                            : 'border-rose-500/70 focus:border-rose-400'
                        }`}
                      />
                      {res.error && <p className="text-[11px] text-rose-400 mt-1">{res.error}</p>}
                    </>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number</label>
                {(() => {
                  const res = validatePhone(resume.personalInfo.phone);
                  return (
                    <>
                      <input
                        type="tel"
                        value={resume.personalInfo.phone}
                        onChange={(e) => updatePersonalInfo('phone', e.target.value)}
                        placeholder="e.g. +1 (555) 019-2834"
                        aria-invalid={!res.valid}
                        className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-slate-100 focus:outline-none ${
                          res.valid
                            ? 'border-slate-800 focus:border-indigo-500'
                            : 'border-rose-500/70 focus:border-rose-400'
                        }`}
                      />
                      {res.error && <p className="text-[11px] text-rose-400 mt-1">{res.error}</p>}
                    </>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location (City, State/Country)</label>
                <input
                  type="text"
                  value={resume.personalInfo.location}
                  onChange={(e) => updatePersonalInfo('location', e.target.value)}
                  placeholder="e.g. San Francisco, CA"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Portfolio / Website</label>
                {(() => {
                  const res = validateUrl(resume.personalInfo.website);
                  return (
                    <>
                      <input
                        type="url"
                        value={resume.personalInfo.website}
                        onChange={(e) => updatePersonalInfo('website', e.target.value)}
                        placeholder="e.g. https://alexvance.dev"
                        aria-invalid={!res.valid}
                        className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-slate-100 focus:outline-none ${
                          res.valid
                            ? 'border-slate-800 focus:border-indigo-500'
                            : 'border-rose-500/70 focus:border-rose-400'
                        }`}
                      />
                      {res.error && <p className="text-[11px] text-rose-400 mt-1">{res.error}</p>}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* Summary Tab */}
        {activeTab === 'summary' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Professional Executive Summary</h2>
                <p className="text-xs text-slate-400">A concise 3-4 sentence hook summarizing your career impact and core strengths</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {lastAiUndo?.kind === 'summary' && (
                  <button
                    type="button"
                    onClick={handleUndoLastAi}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-semibold text-amber-300 transition flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={openSummaryAiModal}
                  disabled={!resume.summary.summaryText.trim()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Rewrite</span>
                </button>
              </div>
            </div>

            <textarea
              value={resume.summary.summaryText}
              onChange={(e) => updateSummary(e.target.value)}
              rows={6}
              placeholder="e.g. Results-driven systems engineer with 8+ years of experience leading cross-functional teams..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
            />
          </div>
        )}

        {/* Work Experience Tab */}
        {activeTab === 'exp' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Professional Experience</h2>
                <p className="text-xs text-slate-400">List in reverse chronological order with action-driven bullet points</p>
              </div>
              <button
                onClick={addExperience}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Role
              </button>
            </div>

            <div className="space-y-4">
              {resume.experiences.map((exp, idx) => (
                <div key={exp.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="text-xs font-bold text-indigo-400">Position #{idx + 1}</span>
                    <button
                      onClick={() => removeExperience(idx)}
                      className="p-1 text-slate-400 hover:text-rose-400 rounded transition"
                      title="Delete experience"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Company</label>
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateExperience(idx, { company: e.target.value })}
                        placeholder="Company name"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Position / Title</label>
                      <input
                        type="text"
                        value={exp.position}
                        onChange={(e) => updateExperience(idx, { position: e.target.value })}
                        placeholder="e.g. Lead Engineer"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Start Date</label>
                      <input
                        type="text"
                        value={exp.startDate}
                        onChange={(e) => updateExperience(idx, { startDate: e.target.value })}
                        placeholder="e.g. 2021"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">End Date</label>
                      {(() => {
                        const dateRes = validateDateRange(exp.startDate, exp.endDate, exp.isCurrent);
                        return (
                          <>
                            <input
                              type="text"
                              disabled={exp.isCurrent}
                              value={exp.isCurrent ? 'Present' : exp.endDate}
                              onChange={(e) => updateExperience(idx, { endDate: e.target.value })}
                              placeholder="e.g. 2024"
                              aria-invalid={!dateRes.valid}
                              className={`w-full px-3 py-1.5 rounded-lg bg-slate-900 border text-xs text-slate-100 focus:outline-none disabled:opacity-50 ${
                                dateRes.valid
                                  ? 'border-slate-800 focus:border-indigo-500'
                                  : 'border-rose-500/70 focus:border-rose-400'
                              }`}
                            />
                            {dateRes.error && (
                              <p className="text-[11px] text-rose-400 mt-1">{dateRes.error}</p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`current_${exp.id}`}
                      checked={exp.isCurrent}
                      onChange={(e) => updateExperience(idx, { isCurrent: e.target.checked })}
                      className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-0"
                    />
                    <label htmlFor={`current_${exp.id}`} className="text-xs text-slate-400 cursor-pointer">
                      I currently work in this role
                    </label>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-slate-400">
                        Bullet Points (One per line)
                      </label>
                      <div className="flex items-center gap-2">
                        {lastAiUndo?.kind === 'exp' && lastAiUndo.expIndex === idx && (
                          <button
                            type="button"
                            onClick={handleUndoLastAi}
                            className="text-[11px] text-amber-300 hover:text-amber-200 flex items-center gap-1 transition"
                          >
                            <Undo2 className="w-3 h-3" /> Undo AI
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openBulletModal(idx)}
                          disabled={!exp.description.trim()}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 disabled:opacity-40 flex items-center gap-1 transition"
                        >
                          <Sparkles className="w-3 h-3" /> Enhance with Power Verbs
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={exp.description}
                      onChange={(e) => updateExperience(idx, { description: e.target.value })}
                      rows={4}
                      placeholder="• Spearheaded development of..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-sans"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Skills Tab */}
        {activeTab === 'skills' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Core Competencies & Skills</h2>
              <p className="text-xs text-slate-400">Target 8-15 core skills that match your industry keywords</p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSkillText}
                onChange={(e) => setNewSkillText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill(newSkillText);
                  }
                }}
                placeholder="Type a skill and press Enter (e.g. React, Docker, Python)..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => addSkill(newSkillText)}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {resume.skills.map((skill) => (
                <span
                  key={skill.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-slate-950 border border-slate-800 text-slate-200 group"
                >
                  {skill.name}
                  <button
                    onClick={() => removeSkill(skill.id)}
                    className="text-slate-500 hover:text-rose-400 transition"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Education Tab */}
        {activeTab === 'edu' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Education & Degrees</h2>
                <p className="text-xs text-slate-400">List universities, colleges, and degrees</p>
              </div>
              <button
                onClick={addEducation}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Degree
              </button>
            </div>

            <div className="space-y-4">
              {resume.educationList.map((edu, idx) => (
                <div key={edu.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="text-xs font-bold text-indigo-400">Degree #{idx + 1}</span>
                    <button
                      onClick={() => removeEducation(idx)}
                      className="p-1 text-slate-400 hover:text-rose-400 rounded transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Institution</label>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                        placeholder="e.g. UC Berkeley"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Degree Type</label>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateEducation(idx, { degree: e.target.value })}
                        placeholder="e.g. Bachelor of Science"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Field of Study</label>
                      <input
                        type="text"
                        value={edu.fieldOfStudy}
                        onChange={(e) => updateEducation(idx, { fieldOfStudy: e.target.value })}
                        placeholder="e.g. Computer Science"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Graduation Year / Period</label>
                      <input
                        type="text"
                        value={edu.endDate}
                        onChange={(e) => updateEducation(idx, { endDate: e.target.value })}
                        placeholder="e.g. 2022"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Projects Tab */}
        {activeTab === 'proj' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-1">Key Projects & Open Source</h2>
                <p className="text-xs text-slate-400">Showcase technical mastery and measurable outcomes</p>
              </div>
              <button
                onClick={addProject}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            </div>

            <div className="space-y-4">
              {resume.projects.map((proj, idx) => (
                <div key={proj.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="text-xs font-bold text-indigo-400">Project #{idx + 1}</span>
                    <button
                      onClick={() => removeProject(idx)}
                      className="p-1 text-slate-400 hover:text-rose-400 rounded transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Project Name</label>
                      <input
                        type="text"
                        value={proj.name}
                        onChange={(e) => updateProject(idx, { name: e.target.value })}
                        placeholder="e.g. ResilientFlow KV"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Role</label>
                      <input
                        type="text"
                        value={proj.role}
                        onChange={(e) => updateProject(idx, { role: e.target.value })}
                        placeholder="e.g. Creator / Lead"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Technologies Used</label>
                      <input
                        type="text"
                        value={proj.technologies}
                        onChange={(e) => updateProject(idx, { technologies: e.target.value })}
                        placeholder="e.g. Go, Raft, Docker, gRPC"
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">Project / Demo Link</label>
                      {(() => {
                        const urlRes = validateUrl(proj.link);
                        return (
                          <>
                            <input
                              type="url"
                              value={proj.link}
                              onChange={(e) => updateProject(idx, { link: e.target.value })}
                              placeholder="e.g. https://github.com/..."
                              aria-invalid={!urlRes.valid}
                              className={`w-full px-3 py-1.5 rounded-lg bg-slate-900 border text-xs text-slate-100 focus:outline-none ${
                                urlRes.valid
                                  ? 'border-slate-800 focus:border-indigo-500'
                                  : 'border-rose-500/70 focus:border-rose-400'
                              }`}
                            />
                            {urlRes.error && (
                              <p className="text-[11px] text-rose-400 mt-1">{urlRes.error}</p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Key Highlights & Impact (Bullets, one per line)
                    </label>
                    <textarea
                      value={proj.description}
                      onChange={(e) => updateProject(idx, { description: e.target.value })}
                      rows={4}
                      placeholder="• Spearheaded architecture...&#10;• Built high-performance API endpoints..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Certifications & Additional Sections Tab */}
        {activeTab === 'certs' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Custom Sections (e.g. Engineering Strengths) */}
            {resume.customSections && resume.customSections.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">Custom Sections & Strengths</h2>
                </div>
                <div className="space-y-4">
                  {resume.customSections.map((sec, secIdx) => (
                    <div key={sec.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <input
                          type="text"
                          value={sec.title}
                          onChange={(e) => {
                            const updated = [...resume.customSections];
                            updated[secIdx] = { ...sec, title: e.target.value };
                            onChange({ ...resume, customSections: updated });
                          }}
                          className="bg-transparent font-bold text-xs text-indigo-400 focus:outline-none border-b border-indigo-500/40 pb-0.5"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                          Key Strengths / Bullet Points (One per line)
                        </label>
                        <textarea
                          value={sec.items.join('\n')}
                          onChange={(e) => {
                            const updated = [...resume.customSections];
                            updated[secIdx] = { ...sec, items: e.target.value.split('\n').filter(Boolean) };
                            onChange({ ...resume, customSections: updated });
                          }}
                          rows={4}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Certifications & Licenses</h2>
                <button
                  onClick={addCertification}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Cert
                </button>
              </div>

              <div className="space-y-3">
                {resume.certifications.map((c, idx) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => updateCertification(idx, { name: e.target.value })}
                      placeholder="Certification name"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      value={c.issuingOrganization}
                      onChange={(e) => updateCertification(idx, { issuingOrganization: e.target.value })}
                      placeholder="Issuing Org (e.g. AWS)"
                      className="w-36 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={() => removeCertification(idx)}
                      className="text-slate-400 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Languages */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Languages</h2>
                <button
                  onClick={addLanguage}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Language
                </button>
              </div>

              {resume.languages.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No languages added yet. Click "Add Language" to include spoken or written languages.</p>
              ) : (
                <div className="space-y-2.5">
                  {resume.languages.map((l) => {
                    const isPreset = LANGUAGE_OPTIONS.includes(l.name);
                    return (
                      <div
                        key={l.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                      >
                        <select
                          value={isPreset ? l.name : '__custom__'}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateLanguage(l.id, { name: val === '__custom__' ? '' : val });
                          }}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                          {LANGUAGE_OPTIONS.map((langName) => (
                            <option key={langName} value={langName}>
                              {langName}
                            </option>
                          ))}
                          <option value="__custom__">Other (Type custom...)</option>
                        </select>
                        {!isPreset && (
                          <input
                            type="text"
                            value={l.name}
                            onChange={(e) => updateLanguage(l.id, { name: e.target.value })}
                            placeholder="Enter language name"
                            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                          />
                        )}
                        <select
                          value={l.proficiency}
                          onChange={(e) => updateLanguage(l.id, { proficiency: e.target.value })}
                          className="sm:w-40 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Native">Native</option>
                          <option value="Fluent">Fluent</option>
                          <option value="Professional">Professional</option>
                          <option value="Conversational">Conversational</option>
                          <option value="Basic">Basic</option>
                        </select>
                        <button
                          onClick={() => removeLanguage(l.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition self-end sm:self-center"
                          title="Remove language"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Section Step Footer (Previous / Next Page) */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950/60 shrink-0">
        <button
          type="button"
          onClick={() => prevTab && handleSelectTab(prevTab.id)}
          disabled={!prevTab}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
          Page {currentTabIndex + 1} of {navItems.length}
        </span>

        {nextTab ? (
          <button
            type="button"
            onClick={() => handleSelectTab(nextTab.id)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition shadow-sm"
          >
            <span>Next Page</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSelectTab(navItems[0].id)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition"
          >
            <span>Back to Start</span>
          </button>
        )}
      </div>

      <AiBulletModal
        isOpen={bulletModal.isOpen}
        onClose={() => setBulletModal((prev) => ({ ...prev, isOpen: false }))}
        originalText={bulletModal.originalText}
        context={bulletModal.context}
        mode={bulletModal.mode}
        resume={resume}
        onApply={handleApplyAiImprovement}
      />
    </div>
  );
};
