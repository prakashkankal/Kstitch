import React from 'react';
import TailorCard from './TailorCard';

const TailorShowcase = ({ tailors, loading, hasMore, lastCardRef }) => {
    // Skeleton Card Component
    const SkeletonCard = () => (
        <div className="flex flex-col h-full w-full rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="skeleton skeleton-img"></div>
            <div className="flex-1">
                <div className="skeleton skeleton-title"></div>
                <div className="skeleton skeleton-text"></div>
                <div className="skeleton skeleton-text-short"></div>
            </div>
        </div>
    );

    // Display all tailors (no limit for infinite scroll)
    const displayTailors = tailors && tailors.length > 0 ? tailors : [];

    return (
        <section className="w-full bg-[#faf8f5] py-6 md:py-8">
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 xl:px-20">
                {/* Section Header */}
                <div className="mb-6">
                    <h2 className="text-2xl font-semibold text-gray-900">
                        Tailors near you
                    </h2>
                </div>

                {/* Tailor Cards Grid - Airbnb Style */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:gap-x-6 md:gap-y-10 md:grid-cols-3 lg:grid-cols-4 xl:gap-x-8">
                    {/* Actual Tailor Cards */}
                    {displayTailors.map((tailor, index) => {
                        if (displayTailors.length === index + 1) {
                            return (
                                <div key={tailor._id || index} ref={lastCardRef}>
                                    <TailorCard tailor={tailor} />
                                </div>
                            );
                        }
                        return <TailorCard key={tailor._id || index} tailor={tailor} />;
                    })}

                    {/* Loading Skeletons - Show for both initial and infinite scroll loading */}
                    {loading && (
                        [...Array(displayTailors.length === 0 ? 8 : 4)].map((_, i) => (
                            <SkeletonCard key={`skeleton-${i}`} />
                        ))
                    )}
                </div>

                {/* No More Tailors Message */}
                {!loading && !hasMore && tailors.length > 0 && (
                    <div className="py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                            <span className="text-lg font-medium text-gray-900">
                                You've seen all tailors
                            </span>
                            <span className="text-sm text-gray-500">
                                Check back later for more!
                            </span>
                        </div>
                    </div>
                )}


                {/* No Tailors Available */}
                {!loading && tailors.length === 0 && (
                    <div className="flex h-64 flex-col items-center justify-center text-center">
                        <p className="text-lg font-medium text-gray-900">
                            No tailors found
                        </p>
                        <p className="text-gray-500">
                            Try adjusting your search filters
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
};

export default TailorShowcase;
