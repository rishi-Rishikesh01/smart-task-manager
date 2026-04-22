import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';

interface ProgressRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  color?: string;
  bgColor?: string;
  textColor?: string;
  label?: string;
  sublabel?: string;
}

export const ProgressRing = ({
  progress,
  size = 140,
  strokeWidth = 12,
  color = '#2F80ED',
  bgColor = '#222222',
  textColor = '#ffffff',
  label,
  sublabel,
}: ProgressRingProps) => {
  const animValue = useRef(new Animated.Value(0)).current;
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const percentage = Math.round(clampedProgress * 100);

  useEffect(() => {
    Animated.spring(animValue, {
      toValue: clampedProgress,
      useNativeDriver: false,
      tension: 20,
      friction: 7,
    }).start();
  }, [clampedProgress]);

  // Since React Native doesn't have SVG by default, we create a visual ring using views
  const innerSize = size - strokeWidth * 2;

  // Determine color based on progress
  const getProgressColor = () => {
    if (clampedProgress >= 1) return '#52c41a'; // Green - goal met!
    if (clampedProgress >= 0.7) return '#2F80ED'; // Blue - almost there
    if (clampedProgress >= 0.4) return '#faad14'; // Orange - halfway
    return '#ff4d4f'; // Red - just started
  };

  const progressColor = color === '#2F80ED' ? getProgressColor() : color;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Background Ring */}
      <View style={[styles.ring, {
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: strokeWidth,
        borderColor: bgColor,
      }]} />
      
      {/* Progress Overlay - Using quadrant approach */}
      {clampedProgress > 0 && (
        <>
          {/* Top-right quadrant */}
          {clampedProgress > 0 && (
            <View style={[styles.quadrant, {
              width: size / 2,
              height: size / 2,
              top: 0,
              right: 0,
              overflow: 'hidden',
            }]}>
              <View style={[styles.quadrantInner, {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: strokeWidth,
                borderColor: progressColor,
                borderLeftColor: clampedProgress < 0.25 ? 'transparent' : progressColor,
                borderBottomColor: clampedProgress < 0.5 ? 'transparent' : progressColor,
                borderRightColor: progressColor,
                borderTopColor: progressColor,
                top: 0,
                right: 0,
              }]} />
            </View>
          )}
        </>
      )}
      
      {/* Inner circle with text */}
      <View style={[styles.innerCircle, {
        width: innerSize,
        height: innerSize,
        borderRadius: innerSize / 2,
      }]}>
        <Text style={[styles.percentage, { color: progressColor, fontSize: size * 0.22 }]}>
          {percentage}%
        </Text>
        {label && (
          <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
            {label}
          </Text>
        )}
        {sublabel && (
          <Text style={[styles.sublabel, { color: textColor, opacity: 0.6 }]} numberOfLines={1}>
            {sublabel}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  ring: {
    position: 'absolute',
  },
  quadrant: {
    position: 'absolute',
  },
  quadrantInner: {
    position: 'absolute',
  },
  innerCircle: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentage: {
    fontWeight: '800',
    letterSpacing: -1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  sublabel: {
    fontSize: 10,
    marginTop: 1,
  },
});
