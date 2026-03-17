import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TailorShowcase from '../components/Customer/TailorShowcase';
import SecondaryHero from '../components/Customer/SecondaryHero';
import ManagementTools from '../components/Tailor/ManagementTools';
import Footer from '../components/Shared/Footer';
import axios from 'axios';
import gsap from 'gsap';
import Navbar from '../components/Shared/Navbar';
import HeroPage from '../components/Customer/HeroPage';
import SearchBar from '../components/Shared/SearchBar';
import API_URL from '../config/api';

const Homepage = () => {
  const [tailors, setTailors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [skip, setSkip] = useState(0);
  const [showNavbarSearch, setShowNavbarSearch] = useState(false);
  const heroSearchRef = useRef(null);

  const [searchParams, setSearchParams] = useState({});

  // Fetch tailors with pagination and search/filter support
  const fetchTailors = async (skipValue = 0, append = false, currentSearchParams = searchParams) => {
    if (loading) return;

    try {
      setLoading(true);
      const limit = 8;

      // Build Query String from params
      let queryStr = `limit=${limit}&skip=${skipValue}`;
      if (currentSearchParams.service) queryStr += `&service=${encodeURIComponent(currentSearchParams.service)}`;
      if (currentSearchParams.location && currentSearchParams.location !== 'Nearby') queryStr += `&locationText=${encodeURIComponent(currentSearchParams.location)}`;
      if (currentSearchParams.lat) queryStr += `&lat=${currentSearchParams.lat}`;
      if (currentSearchParams.lng) queryStr += `&lng=${currentSearchParams.lng}`;
      if (currentSearchParams.radius) queryStr += `&radius=${currentSearchParams.radius}`;

      // Promise.all to synchronize API call + minimum 800ms delay
      const [response] = await Promise.all([
        axios.get(`${API_URL}/api/tailors?${queryStr}`),
        new Promise(resolve => setTimeout(resolve, 800))
      ]);

      const newTailors = response.data.tailors || [];

      if (append) {
        setTailors(prev => [...prev, ...newTailors]);
      } else {
        setTailors(newTailors);
      }

      setHasMore(response.data.hasMore);
      setSkip(skipValue + newTailors.length);
    } catch (error) {
      console.error('Error fetching tailors:', error);
      // Reset tailors if it's not an append to show error/empty state correctly
      if (!append) setTailors([]);
    } finally {
      setLoading(false);
    }
  };


  // Initial fetch
  useEffect(() => {
    fetchTailors(0, false);
  }, []);

  const handleSearch = (searchData) => {
    // searchData: { service, location, lat, lng, radius }
    setSearchParams(searchData);
    setSkip(0);
    setHasMore(true);
    fetchTailors(0, false, searchData);
  };

  // Handle scroll for search bar transitions
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const heroHeight = window.innerHeight * 0.35; // 50vh hero - transition at 35% of viewport

      if (scrollY > heroHeight) {
        // Scrolled past hero - show navbar search, hide hero search
        setShowNavbarSearch(true);
        if (heroSearchRef.current) {
          gsap.to(heroSearchRef.current, {
            opacity: 0,
            y: -20,
            duration: 0.5,
            ease: 'power3.out'
          });
        }
      } else {
        // Near top - hide navbar search, show hero search
        setShowNavbarSearch(false);
        if (heroSearchRef.current) {
          gsap.to(heroSearchRef.current, {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power3.out'
          });
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initialize on mount

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Infinite scroll detection using IntersectionObserver
  const observer = useRef();
  const lastCardRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchTailors(skip, true);
      }
    }, {
      rootMargin: '200px', // Start loading 200px before the card is visible for smoother experience
    });
    
    if (node) observer.current.observe(node);
  }, [loading, hasMore, skip]);

  return (
    <div className="w-full min-h-screen bg-[#faf8f5]">
      {/* Navbar with conditional search bar */}
      <Navbar showSearchBar={showNavbarSearch} onSearch={handleSearch} />

      {/* Hero Section with integrated search bar */}
      <HeroPage
        heroSearchRef={heroSearchRef}
        onSearch={handleSearch}
      />

      {/* Main Content */}
      <div className="relative bg-[#faf8f5] pt-16">
        <TailorShowcase 
          tailors={tailors} 
          loading={loading} 
          hasMore={hasMore} 
          lastCardRef={lastCardRef} 
        />
        <SecondaryHero />
        <ManagementTools />
        <Footer />
      </div>
    </div>
  );
};

export default Homepage;