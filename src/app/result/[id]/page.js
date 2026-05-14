'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import styles from './page.module.css';

export default function ResultPage() {
  const params = useParams();
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchResult() {
      try {
        const res = await fetch(`/api/predictions/${params.id}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Prediction not found.');
          return;
        }

        setPrediction(data.prediction);
      } catch {
        setError('Failed to load result. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    if (params.id) fetchResult();
  }, [params.id]);

  // Confidence color
  const getConfidenceColor = (pct) => {
    if (pct >= 75) return 'var(--accent-success)';
    if (pct >= 50) return 'var(--accent-warning)';
    return 'var(--accent-error)';
  };

  // Confidence label
  const getConfidenceLabel = (pct) => {
    if (pct >= 80) return 'Very High';
    if (pct >= 60) return 'High';
    if (pct >= 40) return 'Moderate';
    return 'Low';
  };

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        <div className="container">
          {loading ? (
            <div className={styles.loadingWrapper}>
              <div className={styles.loadingEmoji}>🐱</div>
              <div className="spinner" style={{ width: 40, height: 40 }} />
              <p className={styles.loadingText}>Loading result...</p>
            </div>
          ) : error ? (
            <div className={styles.errorWrapper}>
              <div className={styles.errorEmoji}>😿</div>
              <h2>Oops!</h2>
              <p className={styles.errorText}>{error}</p>
              <Link href="/" className="btn btn-primary btn-lg">
                ← Try Again
              </Link>
            </div>
          ) : prediction ? (
            <div className={styles.resultGrid}>
              {/* Left: Image */}
              <div className={styles.imageSection}>
                <div className={`glass-card ${styles.imageCard}`}>
                  <div className={styles.imageLabel}>
                    <span className="badge badge-green">✂️ AI Cropped</span>
                  </div>
                  {prediction.cropped_image_url ? (
                    <img
                      src={prediction.cropped_image_url}
                      alt={`Cropped photo of ${prediction.cat_name}`}
                      className={styles.resultImage}
                    />
                  ) : (
                    <div className={styles.noImage}>No cropped image available</div>
                  )}
                </div>
                <p className={styles.catName}>
                  {prediction.cat_name}
                </p>
                <div className={styles.metaTags}>
                  <span className="badge badge-purple">{prediction.breed}</span>
                  <span className="badge badge-pink">{prediction.age_category}</span>
                  <span className="badge badge-green">{prediction.gender}</span>
                </div>
              </div>

              {/* Right: Results */}
              <div className={styles.resultSection}>
                <h1 className={styles.resultTitle}>
                  Weight Estimation
                </h1>

                {/* Weight Display */}
                <div className={`glass-card ${styles.weightCard}`}>
                  <div className={styles.weightIcon}>⚖️</div>
                  <div className={styles.weightValue}>
                    <span className={`gradient-text ${styles.weightNumber}`}>
                      {prediction.estimated_weight_kg}
                    </span>
                    <span className={styles.weightUnit}>kg</span>
                  </div>
                  <p className={styles.weightHint}>Estimated weight</p>
                </div>

                {/* Confidence */}
                <div className={`glass-card ${styles.confidenceCard}`}>
                  <div className={styles.confidenceHeader}>
                    <span>Confidence Score</span>
                    <span
                      className={styles.confidenceValue}
                      style={{ color: getConfidenceColor(prediction.confidence_percentage) }}
                    >
                      {prediction.confidence_percentage}%
                    </span>
                  </div>
                  <div className={styles.confidenceBar}>
                    <div
                      className={styles.confidenceFill}
                      style={{
                        width: `${prediction.confidence_percentage}%`,
                        background: getConfidenceColor(prediction.confidence_percentage),
                      }}
                    />
                  </div>
                  <span
                    className={styles.confidenceLabel}
                    style={{ color: getConfidenceColor(prediction.confidence_percentage) }}
                  >
                    {getConfidenceLabel(prediction.confidence_percentage)} Confidence
                  </span>
                </div>

                {/* AI Reasoning */}
                {prediction.reasoning && (
                  <div className={`glass-card ${styles.reasoningCard}`}>
                    <h3 className={styles.reasoningTitle}>🧠 AI Reasoning</h3>
                    <p className={styles.reasoningText}>{prediction.reasoning}</p>
                  </div>
                )}

                {/* Actions */}
                <div className={styles.actions}>
                  <Link href="/" className="btn btn-primary btn-lg">
                    🐱 Measure Another Cat
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </>
  );
}
