"use client";

import { useState, useRef, useEffect } from "react";
import { Reorder, useDragControls, useMotionValue, useTransform, motion } from "framer-motion";

function useWindowAutoScroll() {
  const scrollSpeed = useRef(0);
  const animationFrame = useRef<number | null>(null);

  const stopScroll = () => {
    if (animationFrame.current !== null) {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = null;
    }
    scrollSpeed.current = 0;
  };

  const startScroll = () => {
    if (animationFrame.current === null) {
      const loop = () => {
        if (scrollSpeed.current !== 0) {
          window.scrollBy(0, scrollSpeed.current);
          animationFrame.current = requestAnimationFrame(loop);
        } else {
          animationFrame.current = null;
        }
      };
      animationFrame.current = requestAnimationFrame(loop);
    }
  };

  const onDrag = (e: MouseEvent | TouchEvent | PointerEvent) => {
    let clientY = 0;
    if ("clientY" in e) {
      clientY = e.clientY;
    } else if ("touches" in e && e.touches.length > 0) {
      clientY = e.touches[0].clientY;
    } else {
      return;
    }

    const viewportHeight = window.innerHeight;
    const threshold = 150; // Distance from edge to start scrolling
    const maxSpeed = 15;

    if (clientY < threshold) {
      // Top edge
      const intensity = (threshold - clientY) / threshold;
      scrollSpeed.current = -maxSpeed * intensity;
      startScroll();
    } else if (clientY > viewportHeight - threshold) {
      // Bottom edge
      const intensity = (clientY - (viewportHeight - threshold)) / threshold;
      scrollSpeed.current = maxSpeed * intensity;
      startScroll();
    } else {
      scrollSpeed.current = 0;
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => stopScroll();
  }, []);

  return { onDrag, onDragEnd: stopScroll };
}

interface ItemProps {
  item: string;
  index: number;
}

function Item({ item, index }: ItemProps) {
  const controls = useDragControls();
  const y = useMotionValue(0);
  const ghostY = useTransform(y, (v) => -v);
  const { onDrag, onDragEnd } = useWindowAutoScroll();

  return (
    <Reorder.Item
      value={item}
      style={{ y, touchAction: "none" }}
      className="relative mb-2 select-none" // confirmed relative for auto z-index
      dragListener={false}
      dragControls={controls}
      dragMomentum={false}
      // removed whileDrag={{ zIndex: 100 }} to rely on native auto z-index for non-static items
      onDrag={onDrag}
      onDragEnd={onDragEnd}
    >
      {/* Ghost: Counter-transforms to stay in place */}
      <motion.div 
         style={{ y: ghostY }} 
         className="absolute inset-0 border-2 border-dashed border-gray-400 bg-gray-100 opacity-80 z-0"
      >
          {/* Optional: You can put a faded copy of content here if desired, 
              but usually a placeholder box is enough. 
              If user wants exact image, we can duplicate the content below. */}
          <div className="flex items-center justify-between p-4">
             <div className="flex items-center gap-4">
               <span className="font-bold text-gray-400 w-8">#{index + 1}</span>
               <span className="text-black">{item}</span>
             </div>
          </div>
      </motion.div>

      {/* Real Item: Moves with parent (mouse) */}
      <div className="relative flex items-center justify-between border-2 border-black p-4 bg-white z-10 transition-shadow">
        <div className="flex items-center gap-4">
          {/* Dynamic Index: Shows current position in list (1-based) */}
          <span className="font-bold text-gray-400 w-8">#{index + 1}</span>
          <span className="text-black">{item}</span>
        </div>
        <div
          className="size-6 bg-black cursor-grab touch-none flex items-center justify-center hover:scale-110 transition-transform active:cursor-grabbing"
          onPointerDown={(e) => controls.start(e)}
          title="Drag handle"
        >
          {/* Optional: Visual indicator inside handle if desired, currently solid black as requested */}
        </div>
      </div>
    </Reorder.Item>
  );
}

export default function Home() {
  // Creating unique items for proper reordering
  const [items, setItems] = useState<string[]>(
    Array.from({ length: 100 }, (_, i) => `Item ${i + 1}`)
  );

  return (
    <div className="flex justify-center min-h-screen bg-gray-100 p-8">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-bold mb-4 text-black">Reorder List</h1>
        {/* Window scroll enabled by removing fixed height/overflow */}
        <div className="w-full border-2 border-black bg-white">
          <Reorder.Group
            axis="y"
            values={items}
            onReorder={setItems}
            className="p-4 relative" 
          >
            {items.map((item, index) => (
              <Item key={item} item={item} index={index} />
            ))}
          </Reorder.Group>
        </div>
      </div>
    </div>
  );
}
