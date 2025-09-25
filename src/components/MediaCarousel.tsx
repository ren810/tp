import { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface MediaItem {
  id: string;
  title: string;
  type: "Show" | "Movie";
  year: number;
  poster: string;
  description?: string;
}

interface MediaCarouselProps {
  title: string;
  items: MediaItem[];
  showViewMore?: boolean;
}

export function MediaCarousel({ title, items, showViewMore = true }: MediaCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -400, behavior: 'smooth' });
      updateScrollButtons();
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 400, behavior: 'smooth' });
      updateScrollButtons();
    }
  };

  const updateScrollButtons = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  return (
    <div className="py-4">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        {showViewMore && (
          <button className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 text-sm">
            View more →
          </button>
        )}
      </div>

      {/* Carousel Container */}
      <div className="relative group">
        {/* Navigation Buttons */}
        {canScrollLeft && (
          <Button
            variant="secondary"
            size="icon"
            onClick={scrollLeft}
            className="carousel-nav left-4 opacity-0 group-hover:opacity-100"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
        )}
        
        {canScrollRight && (
          <Button
            variant="secondary"
            size="icon"
            onClick={scrollRight}
            className="carousel-nav right-4 opacity-0 group-hover:opacity-100"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        )}

        {/* Items Container */}
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth"
          onScroll={updateScrollButtons}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {items.map((item) => (
            <Card
              key={item.id}
              className="flex-shrink-0 w-48 gradient-card border-border/20 hover:border-primary/30 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-glow overflow-hidden group/card"
            >
              {/* Poster Image */}
              <div className="relative aspect-[2/3] bg-gradient-to-br from-muted to-background-secondary">
                <img
                  src={item.poster}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <Button size="sm" className="bg-primary hover:bg-primary-dark">
                    Play
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <h3 className="font-semibold text-sm mb-1 line-clamp-2">{item.title}</h3>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{item.type} • {item.year}</span>
                  <Button variant="ghost" size="icon" className="w-6 h-6">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}