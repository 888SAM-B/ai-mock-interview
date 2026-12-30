import { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input, Textarea } from '../common/Input';
import { Button } from '../common/Button';
import { ErrorBanner } from '../common/ErrorBanner';

export const CustomCategoryModal = ({ open, onClose, onSave, initialCategory = null, saving = false }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [defaultCount, setDefaultCount] = useState(2);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(initialCategory?.name || '');
      setDescription(initialCategory?.description || '');
      setDefaultCount(initialCategory?.defaultCount || 2);
      setError('');
    }
  }, [open, initialCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Category name must be at least 2 characters.');
      return;
    }
    setError('');
    try {
      await onSave({
        name: cleanName,
        description: description.trim(),
        defaultCount: Math.min(10, Math.max(1, Number(defaultCount) || 2)),
      });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to save category.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialCategory ? 'Edit Custom Category' : 'Create Custom Category'}
      subtitle="Custom categories are stored dynamically and fully supported in question generation and scoring."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} onDismiss={() => setError('')} />
        <Input
          label="Category Name"
          placeholder="e.g., System Design, API Security, Cloud DevOps"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          autoFocus
        />
        <Textarea
          label="Focus Description"
          placeholder="Describe what Gemini should evaluate (e.g., Distributed caching, rate limiting, sharding, and reliability trade-offs)."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={240}
        />
        <Input
          label="Default Question Count"
          type="number"
          min={1}
          max={10}
          value={defaultCount}
          onChange={(e) => setDefaultCount(e.target.value)}
          hint="Between 1 and 10 questions (can be adjusted per interview)."
        />
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {initialCategory ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
