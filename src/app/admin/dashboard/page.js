'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import styles from './page.module.css';

export default function AdminDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState({ totalPredictions: 0, averageWeight: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ breed: '', age_category: '', gender: '' });

  // Auth guard
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  // Fetch predictions
  const fetchPredictions = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (filters.breed) params.set('breed', filters.breed);
      if (filters.age_category) params.set('age_category', filters.age_category);
      if (filters.gender) params.set('gender', filters.gender);

      const res = await fetch(`/api/predictions?${params}`);
      const data = await res.json();

      if (res.ok) {
        setPredictions(data.predictions);
        setStats(data.stats);
        setPagination(data.pagination);
      }
    } catch (err) {
      console.error('Failed to fetch:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchPredictions();
    }
  }, [status, fetchPredictions]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyFilters = () => {
    fetchPredictions(1);
  };

  const handleClearFilters = () => {
    setFilters({ breed: '', age_category: '', gender: '' });
    setTimeout(() => fetchPredictions(1), 0);
  };
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this prediction and its images? This action cannot be undone.')) {
      return;
    }

    try {
      const res = await fetch(`/api/predictions/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        // Refresh the list
        fetchPredictions(pagination.page);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete prediction.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      alert('An error occurred while deleting.');
    }
  };

  // Don't render until auth is checked
  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <>
        <Navbar />
        <main className={styles.main}>
          <div className={styles.loadingWrapper}>
            <div className="spinner" style={{ width: 40, height: 40 }} />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className={styles.main}>
        <div className="container">
          {/* Header */}
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>📊 Admin Dashboard</h1>
              <p className={styles.subtitle}>
                Welcome back, <strong>{session?.user?.email}</strong>
              </p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/admin/login' })}
              className="btn btn-ghost"
            >
              🚪 Sign Out
            </button>
          </div>

          {/* Summary Cards */}
          <div className={styles.statsGrid}>
            <div className={`glass-card ${styles.statCard}`}>
              <div className={styles.statIcon}>🐱</div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{stats.totalPredictions}</span>
                <span className={styles.statLabel}>Total Predictions</span>
              </div>
            </div>
            <div className={`glass-card ${styles.statCard}`}>
              <div className={styles.statIcon}>⚖️</div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{stats.averageWeight} kg</span>
                <span className={styles.statLabel}>Average Weight</span>
              </div>
            </div>
            <div className={`glass-card ${styles.statCard}`}>
              <div className={styles.statIcon}>📄</div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{pagination.total}</span>
                <span className={styles.statLabel}>Filtered Results</span>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className={`glass-card ${styles.filtersCard}`}>
            <h3 className={styles.filtersTitle}>🔍 Filters</h3>
            <div className={styles.filtersRow}>
              <input
                type="text"
                className="form-input"
                placeholder="Search breed..."
                value={filters.breed}
                onChange={(e) => handleFilterChange('breed', e.target.value)}
              />
              <select
                className="form-select"
                value={filters.age_category}
                onChange={(e) => handleFilterChange('age_category', e.target.value)}
              >
                <option value="">All Ages</option>
                <option value="Kitten">Kitten</option>
                <option value="Adult">Adult</option>
                <option value="Senior">Senior</option>
              </select>
              <select
                className="form-select"
                value={filters.gender}
                onChange={(e) => handleFilterChange('gender', e.target.value)}
              >
                <option value="">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
              <button className="btn btn-primary" onClick={handleApplyFilters}>
                Apply
              </button>
              <button className="btn btn-ghost" onClick={handleClearFilters}>
                Clear
              </button>
            </div>
          </div>

          {/* Data Table */}
          <div className={`glass-card ${styles.tableCard}`}>
            {loading ? (
              <div className={styles.tableLoading}>
                <div className="spinner" style={{ width: 32, height: 32 }} />
                <p>Loading predictions...</p>
              </div>
            ) : predictions.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📭</div>
                <p>No predictions found</p>
              </div>
            ) : (
              <>
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Date</th>
                        <th>Cat Name</th>
                        <th>Breed</th>
                        <th>Age</th>
                        <th>Gender</th>
                         <th>Weight (kg)</th>
                        <th>Confidence</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {predictions.map((p) => (
                        <tr key={p.id}>
                          <td>
                            {p.cropped_image_url ? (
                              <img
                                src={p.cropped_image_url}
                                alt={p.cat_name}
                                className={styles.thumbnail}
                              />
                            ) : (
                              <div className={styles.noThumb}>🐱</div>
                            )}
                          </td>
                          <td className={styles.dateCell}>
                            {new Date(p.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                          <td className={styles.nameCell}>{p.cat_name}</td>
                          <td>{p.breed}</td>
                          <td>
                            <span className="badge badge-purple">{p.age_category}</span>
                          </td>
                          <td>
                            <span className={`badge ${p.gender === 'Male' ? 'badge-green' : 'badge-pink'}`}>
                              {p.gender}
                            </span>
                          </td>
                          <td className={styles.weightCell}>
                            {p.estimated_weight_kg ?? '—'}
                          </td>
                          <td>
                            {p.confidence_percentage != null ? (
                              <span className={styles.confidenceBadge}>
                                {p.confidence_percentage}%
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            <button
                              onClick={() => handleDelete(p.id)}
                              className={styles.deleteBtn}
                              title="Delete Prediction"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className={styles.pagination}>
                  <button
                    className="btn btn-secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => fetchPredictions(pagination.page - 1)}
                  >
                    ← Previous
                  </button>
                  <span className={styles.pageInfo}>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    className="btn btn-secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => fetchPredictions(pagination.page + 1)}
                  >
                    Next →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
