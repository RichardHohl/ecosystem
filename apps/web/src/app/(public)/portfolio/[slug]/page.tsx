'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/supabaseClient';
import { useDarkMode } from "@/providers/AppProviders";
import Image from 'next/image';

interface PortfolioItem {
  id: string;
  client_id: string;
  title: string;
  description: string;
  image_url?: string;
  video_url?: string;
  link?: string;
  public: boolean;
  created_at: string;
}

interface ClientInfo {
  business_name: string;
  users: {
    full_name: string;
    email: string;
  }[];
}

export default function PublicPortfolioPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { darkMode } = useDarkMode();
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<{ url: string; alt: string } | null>(null);

  useEffect(() => {
    if (!slug) {
      setError('No portfolio specified.');
      setLoading(false);
      return;
    }

    const fetchPortfolio = async () => {
      setLoading(true);
      setError(null);

      try {
        // Convert slug back to searchable text
        const searchText = slug.replace(/-/g, ' ').toLowerCase();
        
        // First try to find by business name
        let { data: client, error: clientError } = await supabase
          .from('clients')
          .select('id, business_name, users(full_name, email)')
          .ilike('business_name', `%${searchText}%`)
          .single();

        // If not found by business name, try by full name
        if (clientError) {
          const { data: clientByName, error: nameError } = await supabase
            .from('clients')
            .select('id, business_name, users(full_name, email)')
            .ilike('users.full_name', `%${searchText}%`)
            .single();
          
          if (nameError) {
            setError('Portfolio not found.');
            setLoading(false);
            return;
          }
          client = clientByName;
        }

        setClientInfo(client);

        // Fetch public portfolio items
        const { data: items, error: itemsError } = await supabase
          .from('portfolio_items')
          .select('*')
          .eq('client_id', client!.id)
          .eq('public', true)
          .order('created_at', { ascending: false });

        if (itemsError) {
          setError('Failed to load portfolio items.');
          setLoading(false);
          return;
        }

        setPortfolioItems(items || []);
        setLoading(false);
      } catch (error) {
        setError('Failed to load portfolio.');
        setLoading(false);
      }
    };

    fetchPortfolio();
  }, [slug]);

  const handleImageClick = (imageUrl: string, description: string) => {
    setSelectedImage({ url: imageUrl, alt: description });
  };

  const closeModal = () => {
    setSelectedImage(null);
  };

  // Close modal on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    if (selectedImage) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [selectedImage]);

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: darkMode ? 'var(--color-card-bg)' : '#f5f5f5',
        color: darkMode ? '#fff' : '#222'
      }}>
        <div>Loading portfolio...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: darkMode ? 'var(--color-card-bg)' : '#f5f5f5',
        color: darkMode ? '#fff' : '#222'
      }}>
        <div style={{ color: 'var(--color-error-text)' }}>{error}</div>
      </div>
    );
  }

  return (
    <>
      <div style={{ 
        minHeight: '100vh',
        background: darkMode ? 'var(--color-card-bg)' : '#f5f5f5',
        color: darkMode ? '#fff' : '#222',
        padding: '2rem 1rem'
      }}>
        <div style={{ 
          maxWidth: 1400, 
          margin: '0 auto',
          background: 'var(--color-card-bg)',
          borderRadius: 16,
          padding: '2rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
              {clientInfo?.business_name || 'Portfolio'}
            </h1>
            {clientInfo?.users?.[0]?.full_name && (
              <p style={{ fontSize: '1.1rem', opacity: 0.8 }}>
                by {clientInfo.users[0].full_name}
              </p>
            )}
          </div>

          {/* Portfolio Items Grid */}
          {portfolioItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', opacity: 0.6 }}>
              <p>No portfolio items available.</p>
            </div>
          ) : (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              gap: '2rem',
              padding: '1rem 0'
            }}>
              {portfolioItems.map(item => (
                <div key={item.id} style={{ 
                  background: 'var(--color-input-bg)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid var(--color-input-border)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  cursor: item.link ? 'pointer' : 'default'
                }}
                onClick={() => {
                  if (item.link) {
                    window.open(item.link, '_blank', 'noopener,noreferrer');
                  }
                }}
                onMouseEnter={(e) => {
                  if (item.link) {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.15)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (item.link) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                  }
                }}
                >
                  {/* Media */}
                  <div style={{ 
                    width: '100%', 
                    height: 280, 
                    position: 'relative',
                    background: 'var(--color-input-border)'
                  }}>
                    {item.image_url ? (
                      <div 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleImageClick(item.image_url!, item.description);
                        }}
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                      >
                        <Image 
                          src={item.image_url} 
                          alt={item.description}
                          fill
                          style={{ 
                            objectFit: 'cover'
                          }}
                          onError={(e) => {
                            // Hide the image if it fails to load
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                        <div style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          background: 'rgba(0, 0, 0, 0.7)',
                          color: 'white',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          opacity: 0,
                          transition: 'opacity 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        >
                          Click to enlarge
                        </div>
                      </div>
                    ) : item.video_url ? (
                      <video 
                        src={item.video_url} 
                        controls
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          objectFit: 'cover' 
                        }}
                      />
                    ) : (
                      <div style={{ 
                        width: '100%', 
                        height: '100%', 
                        background: 'var(--color-input-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-input-text)',
                        fontSize: '0.9rem',
                        opacity: 0.6
                      }}>
                        No Media
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div style={{ padding: '1rem' }}>
                    <p style={{ 
                      fontSize: '0.9rem', 
                      lineHeight: 1.4, 
                      opacity: 0.8,
                      margin: 0,
                      color: 'var(--color-input-text)'
                    }}>
                      {item.description}
                    </p>
                    {item.link && (
                      <div style={{ 
                        marginTop: '0.5rem',
                        fontSize: '0.8rem',
                        opacity: 0.6,
                        color: 'var(--color-accent)'
                      }}>
                        Click to view project →
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '2rem'
          }}
          onClick={closeModal}
        >
          <div 
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Image 
              src={selectedImage.url} 
              alt={selectedImage.alt}
              width={1200}
              height={800}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: '8px'
              }}
            />
            <button
              onClick={closeModal}
              style={{
                position: 'absolute',
                top: '-40px',
                right: '0',
                background: 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                color: 'white',
                fontSize: '24px',
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
} 