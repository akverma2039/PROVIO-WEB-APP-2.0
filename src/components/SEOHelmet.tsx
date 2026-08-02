import React, { useEffect } from 'react';
import { CityConfig } from '../lib/cities';
import { ServiceOffer } from '../types';

interface SEOHelmetProps {
  city?: CityConfig;
  service?: ServiceOffer;
  canonicalPath?: string;
}

export const SEOHelmet: React.FC<SEOHelmetProps> = ({ city, service, canonicalPath }) => {
  useEffect(() => {
    const currentDomain = window.location.origin;
    const fullCanonicalUrl = `${currentDomain}${canonicalPath || window.location.pathname}`;

    // 1. Dynamic Title
    let title = 'Provio - 30-Min On-Demand Home Services | Electricians & Plumbers';
    if (city && service) {
      title = `${service.title} in ${city.name} | 30-Min Doorstep Service | Provio`;
    } else if (city) {
      title = city.metaTitle;
    } else if (service) {
      title = `${service.title} - Fast 30-Min Doorstep Repair | Provio`;
    }

    document.title = title;

    // 2. Dynamic Description
    let description = 'Book verified electricians and plumbers with 30-minute flash doorstep arrival, transparent pricing, and trusted professionals.';
    if (city && service) {
      description = `Book verified ${service.title.toLowerCase()}s in ${city.name}. Fast doorstep service in ${city.avgArrivalMins} mins, transparent pricing starting at ₹199, and background-checked pros in ${city.name}.`;
    } else if (city) {
      description = city.metaDescription;
    }

    // Helper to update or create meta tag
    const setMetaTag = (selector: string, attrName: string, attrVal: string, content: string) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Standard Meta Description
    setMetaTag('meta[name="description"]', 'name', 'description', description);

    // Open Graph Tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', fullCanonicalUrl);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'Provio Home Services');

    // Twitter Card Tags
    setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    // Canonical Tag
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', fullCanonicalUrl);

    // 3. JSON-LD Structured Data Schema (LocalBusiness & Service)
    const schemaData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'LocalBusiness',
          '@id': `${currentDomain}/#localbusiness`,
          'name': city ? `Provio Home Services ${city.name}` : 'Provio Home Services',
          'url': fullCanonicalUrl,
          'telephone': '+91-9876543210',
          'priceRange': '₹₹',
          'image': 'https://res.cloudinary.com/dms5iulca/image/upload/v1785500822/Provio-Electrician_fl64m4.png',
          'address': {
            '@type': 'PostalAddress',
            'addressLocality': city ? city.name : 'Delhi NCR',
            'addressRegion': city ? city.state : 'Delhi NCR',
            'addressCountry': 'IN'
          },
          'geo': {
            '@type': 'GeoCoordinates',
            'latitude': city ? city.lat : 28.6139,
            'longitude': city ? city.lng : 77.2090
          },
          'areaServed': city ? city.serviceAreas : ['Delhi', 'Gurugram'],
          'aggregateRating': {
            '@type': 'AggregateRating',
            'ratingValue': '4.9',
            'reviewCount': city ? '3450' : '5000'
          }
        },
        {
          '@type': 'Service',
          'name': service ? `${service.title} in ${city?.name || 'Delhi NCR'}` : 'Home Repair Services',
          'provider': {
            '@type': 'LocalBusiness',
            'name': 'Provio Home Services'
          },
          'areaServed': {
            '@type': 'AdministrativeArea',
            'name': city ? city.name : 'Delhi NCR'
          },
          'hasOfferCatalog': {
            '@type': 'OfferCatalog',
            'name': service ? service.title : 'Electrical & Plumbing Repairs',
            'itemListElement': service ? service.subCategories.map(sc => ({
              '@type': 'Offer',
              'itemOffered': {
                '@type': 'Service',
                'name': sc.title,
                'description': sc.description
              },
              'priceSpecification': {
                '@type': 'UnitPriceSpecification',
                'price': sc.estimatedPrice,
                'priceCurrency': 'INR'
              }
            })) : []
          }
        }
      ]
    };

    let scriptTag = document.querySelector('script[id="provio-json-ld"]');
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.setAttribute('id', 'provio-json-ld');
      scriptTag.setAttribute('type', 'application/ld+json');
      document.head.appendChild(scriptTag);
    }
    scriptTag.textContent = JSON.stringify(schemaData, null, 2);

  }, [city, service, canonicalPath]);

  return null;
};
