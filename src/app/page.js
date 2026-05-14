'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import styles from './page.module.css';

const BREEDS = [
  'Domestic Shorthair', 'Domestic Longhair', 'Persian', 'Siamese',
  'Maine Coon', 'Ragdoll', 'Bengal', 'Abyssinian', 'British Shorthair',
  'Scottish Fold', 'Sphynx', 'Russian Blue', 'Norwegian Forest Cat',
  'Birman', 'Oriental Shorthair', 'Devon Rex', 'Burmese', 'Exotic Shorthair',
  'American Shorthair', 'Munchkin', 'Turkish Angora', 'Savannah', 'Other',
];

const LOADING_STAGES = [
  { key: 'resize', label: 'Auto-Resizing Image...', icon: '📐', duration: 1000 },
  { key: 'crop', label: 'Detecting & Cropping Cat...', icon: '✂️', duration: 2000 },
  { key: 'ai', label: 'Estimating Weight via AI...', icon: '🤖', duration: 3000 },
];

export default function HomePage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  // Form state
  const [catName, setCatName] = useState('');
  const [breed, setBreed] = useState('');
  const [ageCategory, setAgeCategory] = useState('');
  const [gender, setGender] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Loading state
  const [isLoading, setIsLoading] = useState(false);
  const [currentStage, setCurrentStage] = useState(-1);
  const [error, setError] = useState('');

  // Handle image selection
  const handleImageSelect = useCallback((file) => {
    if (!file) return;

    // Validate type
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      setError('Please upload a JPG or PNG image.');
      return;
    }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image is too large. Maximum size is 5MB.');
      return;
    }

    setError('');
    setImageFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  // Drag & Drop handlers
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleImageSelect(file);
  }, [handleImageSelect]);

  const handleFileInput = useCallback((e) => {
    handleImageSelect(e.target.files[0]);
  }, [handleImageSelect]);

  const removeImage = useCallback(() => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  // Submit prediction
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate
    if (!catName.trim()) return setError('Please enter your cat\'s name.');
    if (!breed) return setError('Please select a breed.');
    if (!ageCategory) return setError('Please select an age category.');
    if (!gender) return setError('Please select a gender.');
    if (!imageFile) return setError('Please upload an image of your cat.');

    setIsLoading(true);

    // Simulate loading stages
    for (let i = 0; i < LOADING_STAGES.length; i++) {
      setCurrentStage(i);
      await new Promise((r) => setTimeout(r, LOADING_STAGES[i].duration));
    }

    try {
      const formData = new FormData();
      formData.append('cat_name', catName.trim());
      formData.append('breed', breed);
      formData.append('age_category', ageCategory);
      formData.append('gender', gender);
      formData.append('image', imageFile);

      const res = await fetch('/api/predict', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Something went wrong. Please try again.');
        setIsLoading(false);
        setCurrentStage(-1);
        return;
      }

      // Navigate to result page
      router.push(`/result/${data.prediction.id}`);
    } catch (err) {
      setError('Network error. Please check your connection and try again.');
      setIsLoading(false);
      setCurrentStage(-1);
    }
  };

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        {/* Hero Section */}
        <section className={styles.hero}>
          <div className={styles.heroGlow} />
          <div className="container">
            <div className={styles.heroContent}>
              <span className={`badge badge-purple ${styles.heroBadge} animate-fade-in`}>
                ✨ Powered by Hybrid AI
              </span>
              <h1 className={`${styles.heroTitle} animate-fade-in-up stagger-1`}>
                Estimate Your Cat&apos;s
                <br />
                <span className="gradient-text">Weight Instantly</span>
              </h1>
              <p className={`${styles.heroDesc} animate-fade-in-up stagger-2`}>
                Upload a photo and let our AI — powered by YOLO computer vision and
                Google Gemini — estimate your cat&apos;s weight with high accuracy.
              </p>
              <div className={`${styles.heroPills} animate-fade-in-up stagger-3`}>
                <span className={styles.pill}>🔍 YOLO Detection</span>
                <span className={styles.pill}>🤖 Gemini AI</span>
                <span className={styles.pill}>⚡ Instant Results</span>
              </div>
            </div>
          </div>
        </section>

        {/* Prediction Form */}
        <section className={styles.formSection} id="predict">
          <div className="container">
            {isLoading ? (
              /* Loading State */
              <div className={`glass-card ${styles.loadingCard}`}>
                <div className={styles.loadingEmoji}>🐱</div>
                <h2 className={styles.loadingTitle}>Analyzing Your Cat...</h2>
                <div className={styles.stages}>
                  {LOADING_STAGES.map((stage, i) => (
                    <div
                      key={stage.key}
                      className={`${styles.stage} ${
                        i < currentStage
                          ? styles.stageDone
                          : i === currentStage
                          ? styles.stageActive
                          : styles.stagePending
                      }`}
                    >
                      <div className={styles.stageIcon}>
                        {i < currentStage ? '✅' : stage.icon}
                      </div>
                      <span className={styles.stageLabel}>{stage.label}</span>
                      {i === currentStage && (
                        <div className="spinner" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Form */
              <form className={styles.formGrid} onSubmit={handleSubmit}>
                {/* Left: Image Upload */}
                <div className={styles.formLeft}>
                  <h2 className={styles.sectionTitle}>
                    📸 Upload Cat Photo
                  </h2>
                  <div
                    className={`${styles.dropzone} ${isDragging ? styles.dropzoneDragging : ''} ${
                      imagePreview ? styles.dropzoneHasImage : ''
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => !imagePreview && fileInputRef.current?.click()}
                  >
                    {imagePreview ? (
                      <div className={styles.previewWrapper}>
                        <img src={imagePreview} alt="Cat preview" className={styles.previewImage} />
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage();
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className={styles.dropzoneContent}>
                        <div className={styles.dropzoneIcon}>📷</div>
                        <p className={styles.dropzoneText}>
                          Drag & drop your cat photo here
                        </p>
                        <p className={styles.dropzoneHint}>
                          or click to browse • JPG, PNG • Max 5MB
                        </p>
                        <span className="btn btn-secondary" style={{ marginTop: '0.75rem' }}>
                          Choose File
                        </span>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png"
                      onChange={handleFileInput}
                      className={styles.fileInput}
                    />
                  </div>
                  <p className={styles.imageHint}>
                    💡 Tip: Use a clear side-view photo for best results
                  </p>
                </div>

                {/* Right: Metadata Form */}
                <div className={styles.formRight}>
                  <h2 className={styles.sectionTitle}>
                    🐾 Cat Information
                  </h2>
                  <div className={styles.formFields}>
                    {/* Cat Name */}
                    <div className="form-group">
                      <label className="form-label" htmlFor="catName">Cat Name</label>
                      <input
                        id="catName"
                        type="text"
                        className="form-input"
                        placeholder="e.g. Whiskers"
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        maxLength={50}
                      />
                    </div>

                    {/* Breed */}
                    <div className="form-group">
                      <label className="form-label" htmlFor="breed">Breed</label>
                      <select
                        id="breed"
                        className="form-select"
                        value={breed}
                        onChange={(e) => setBreed(e.target.value)}
                      >
                        <option value="">Select breed...</option>
                        {BREEDS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>

                    {/* Age Category */}
                    <div className="form-group">
                      <label className="form-label">Age Category</label>
                      <div className="radio-group">
                        {['Kitten', 'Adult', 'Senior'].map((age) => (
                          <div className="radio-option" key={age}>
                            <input
                              type="radio"
                              id={`age-${age}`}
                              name="age_category"
                              value={age}
                              checked={ageCategory === age}
                              onChange={(e) => setAgeCategory(e.target.value)}
                            />
                            <label htmlFor={`age-${age}`}>
                              {age === 'Kitten' ? '🐱' : age === 'Adult' ? '🐈' : '🐈‍⬛'} {age}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Gender */}
                    <div className="form-group">
                      <label className="form-label">Gender</label>
                      <div className="radio-group">
                        {['Male', 'Female'].map((g) => (
                          <div className="radio-option" key={g}>
                            <input
                              type="radio"
                              id={`gender-${g}`}
                              name="gender"
                              value={g}
                              checked={gender === g}
                              onChange={(e) => setGender(e.target.value)}
                            />
                            <label htmlFor={`gender-${g}`}>
                              {g === 'Male' ? '♂️' : '♀️'} {g}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className={styles.errorMsg}>
                      <span>⚠️</span>
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '1rem' }}>
                    🔬 Estimate Weight
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Features Section */}
        <section className={styles.features}>
          <div className="container">
            <h2 className={styles.featuresTitle}>How It Works</h2>
            <div className={styles.featureGrid}>
              {[
                { icon: '📸', title: 'Upload Photo', desc: 'Take a clear photo of your cat and upload it through our easy drag & drop interface.' },
                { icon: '🔍', title: 'AI Detection', desc: 'YOLO computer vision detects your cat and precisely crops the image, removing background noise.' },
                { icon: '🧠', title: 'Weight Analysis', desc: 'Google Gemini AI analyzes breed, body condition, and visual cues to estimate the weight.' },
                { icon: '📊', title: 'Get Results', desc: 'Receive an instant weight estimation with confidence score and detailed AI reasoning.' },
              ].map((f, i) => (
                <div key={i} className={`glass-card ${styles.featureCard}`}>
                  <div className={styles.featureIcon}>{f.icon}</div>
                  <h3 className={styles.featureTitle}>{f.title}</h3>
                  <p className={styles.featureDesc}>{f.desc}</p>
                  <div className={styles.featureStep}>Step {i + 1}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className={styles.footer}>
          <div className="container">
            <p>© 2026 CatWeight AI — Built with 🐱 YOLO + Gemini</p>
          </div>
        </footer>
      </main>
    </>
  );
}
