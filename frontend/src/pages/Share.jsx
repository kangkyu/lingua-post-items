import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { translationService, passageService, sentenceService } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import LanguageRadios from '@/components/LanguageRadios';
import { LIMITS } from '@/lib/limits';
import { LANGUAGES, SOURCE_LANGUAGES } from '@/lib/languages';
import { Languages, Send } from 'lucide-react';

const Share = () => {
  const { user, sessionToken } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const isEditMode = !!editId;
  const templateId = searchParams.get('template');
  // Translating an existing passage: the source text is fixed and shared, so
  // the new translation attaches to it by id rather than by re-typing it.
  const passageId = searchParams.get('passage');
  const isPrefilled = !isEditMode && (!!templateId || !!passageId);

  const [formData, setFormData] = useState({
    sourceName: '',
    originalText: '',
    translatedText: '',
    sourceLanguage: 'en',
    targetLanguage: '', // set deliberately -- there is no default target language
    context: ''
  });
  const [isLoadingTranslation, setIsLoadingTranslation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!passageId) return;

    const loadPassage = async () => {
      try {
        setIsLoadingTranslation(true);
        const passage = await passageService.getPassage(passageId);
        setFormData((prev) => ({
          ...prev,
          sourceName: passage.work.title,
          originalText: passage.text,
          translatedText: '',
          sourceLanguage: passage.work.language,
          // Carry over the language the reader was reading in.
          targetLanguage: searchParams.get('lang') || prev.targetLanguage,
          context: passage.context || ''
        }));
      } catch (error) {
        console.error('Failed to load passage:', error);
        alert('Failed to load that passage. Please try again.');
      } finally {
        setIsLoadingTranslation(false);
      }
    };

    loadPassage();
  }, [passageId, searchParams]);

  useEffect(() => {
    const sourceTranslationId = editId || templateId;
    if (!sourceTranslationId) return;

    const loadTranslation = async () => {
      try {
        setIsLoadingTranslation(true);
        const translation = await translationService.getTranslationById(sourceTranslationId);
        setFormData({
          sourceName: translation.sourceName || '',
          originalText: translation.originalText,
          translatedText: isEditMode ? translation.translatedText : '',
          sourceLanguage: translation.sourceLanguage,
          targetLanguage: translation.targetLanguage,
          context: translation.context || ''
        });
      } catch (error) {
        console.error('Failed to load translation:', error);
        alert('Failed to load translation. Please try again.');
      } finally {
        setIsLoadingTranslation(false);
      }
    };

    loadTranslation();
  }, [isEditMode, editId, templateId]);

  if (!user) {
    return (
      <div className="text-center py-12">
        <Languages className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-slate-700 mb-2">Sign in to add a sentence</h2>
        <p className="text-slate-500">You need to be signed in to add sentences and translate them.</p>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!sessionToken) {
      alert('You must be signed in to create a translation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const translationData = {
        passageId: passageId ? parseInt(passageId, 10) : undefined,
        originalText: formData.originalText,
        translatedText: formData.translatedText,
        sourceLanguage: formData.sourceLanguage,
        targetLanguage: formData.targetLanguage,
        sourceName: formData.sourceName || null,
        context: formData.context || null
      };

      if (isEditMode) {
        await translationService.updateTranslation(editId, translationData, sessionToken);
        alert('Translation updated successfully!');
      } else {
        // Your own translation is optional: a sentence can be posted for
        // others to take the first try at.
        const language = formData.targetLanguage;
        const page = formData.translatedText.trim()
          ? `/translations/${(await translationService.createTranslation(translationData, sessionToken)).id}`
          : `/sentences/${(await sentenceService.createSentence(translationData, sessionToken)).id}${language ? `?lang=${encodeURIComponent(language)}` : ''}`;
        navigate(page);
        return;
      }

      navigate(`/translations/${editId}`);
    } catch (error) {
      console.error(`Failed to ${isEditMode ? 'update' : 'create'} translation:`, error);
      alert(error.reason || `Failed to ${isEditMode ? 'update' : 'create'} translation. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingTranslation) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Loading translation...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          {isEditMode ? 'Edit Translation' : 'Add a sentence you love'}
        </h1>
        <p className="text-slate-600">
          {isEditMode ? 'Update your translation details.' : 'Translate it yourself and invite nitpicks, or leave it for others to try first.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isEditMode ? 'Edit Translation' : 'The sentence'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Source (Optional)
              </label>
              <Input
                value={formData.sourceName}
                onChange={(e) => setFormData({ ...formData, sourceName: e.target.value })}
                placeholder="e.g., Pride and Prejudice"
                maxLength={LIMITS.sourceName}
                readOnly={isPrefilled}
                className={isPrefilled ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LanguageRadios
                legend="Source language"
                name="sourceLanguage"
                languages={SOURCE_LANGUAGES}
                value={formData.sourceLanguage}
                onChange={(code) => setFormData({
                  ...formData,
                  sourceLanguage: code,
                  targetLanguage: formData.targetLanguage === code ? '' : formData.targetLanguage
                })}
                required
                disabled={isPrefilled}
              />
              <LanguageRadios
                legend="Target language"
                name="targetLanguage"
                languages={LANGUAGES.filter((code) => code !== formData.sourceLanguage)}
                value={formData.targetLanguage}
                onChange={(code) => setFormData({ ...formData, targetLanguage: code })}
                required={isEditMode || !!formData.translatedText.trim()}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Original Text
              </label>
              <Textarea
                rows={3}
                value={formData.originalText}
                onChange={(e) => setFormData({ ...formData, originalText: e.target.value })}
                placeholder="Enter the original text..."
                maxLength={LIMITS.text}
                required
                readOnly={isPrefilled}
                className={isPrefilled ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Translation{isEditMode ? '' : ' (Optional)'}
              </label>

              <Textarea
                rows={3}
                value={formData.translatedText}
                onChange={(e) => setFormData({ ...formData, translatedText: e.target.value })}
                placeholder="Enter your translation..."
                maxLength={LIMITS.text}
                required={isEditMode}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Context (Optional)
              </label>
              <Input
                value={formData.context}
                onChange={(e) => setFormData({ ...formData, context: e.target.value })}
                placeholder="e.g., Chapter 3, Page 45"
                maxLength={LIMITS.context}
                readOnly={isPrefilled}
                className={isPrefilled ? 'bg-slate-100 text-slate-600 cursor-not-allowed' : ''}
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-teal-500 hover:bg-teal-600"
              disabled={isSubmitting}
            >
              <Send className="w-4 h-4 mr-2" />
              {isSubmitting
                ? (isEditMode ? 'Updating...' : 'Creating...')
                : (isEditMode ? 'Update Translation' : 'Add sentence')
              }
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Share;
