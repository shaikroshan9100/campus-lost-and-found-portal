const Item = require('../models/Item');

/**
 * Checks for potential matching items based on title, category, location, and type.
 * e.g., If user is reporting LOST, checks existing FOUND items (and active LOST items).
 * If user is reporting FOUND, checks existing LOST items.
 */
async function findSimilarItems({ title, category, location, type, excludeId }) {
  if (!title) return [];

  // Extract clean keywords (lowercase, alphanumeric, length > 2)
  const keywords = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((word) => word.length > 2);

  // Target opposite type (lost <-> found) plus same type to catch duplicate reports
  const oppositeType = type === 'lost' ? 'found' : 'lost';

  const orConditions = [];
  if (category) {
    orConditions.push({ category: category });
  }
  if (location) {
    orConditions.push({ location: location });
  }
  if (keywords.length > 0) {
    orConditions.push({
      title: {
        $regex: keywords.join('|'),
        $options: 'i'
      }
    });
  }

  if (orConditions.length === 0) {
    return [];
  }

  const query = {
    status: 'active',
    $or: orConditions
  };

  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const candidates = await Item.find(query)
    .populate('reportedBy', 'name')
    .select('-contactInfo')
    .limit(20)
    .lean();

  // Score each candidate
  const scoredItems = candidates.map((item) => {
    let score = 0;
    const matchReasons = [];

    // Category match
    if (item.category === category) {
      score += 35;
      matchReasons.push('Matching category');
    }

    // Location match
    if (item.location === location) {
      score += 25;
      matchReasons.push('Matching campus location');
    }

    // Type relationship: opposite type is high priority (e.g., lost vs found)
    if (item.type === oppositeType) {
      score += 20;
      matchReasons.push(`Opposite type (${oppositeType.toUpperCase()} item reported)`);
    }

    // Title keyword match
    const itemWords = (item.title + ' ' + (item.description || ''))
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2);

    let matchingKeywords = 0;
    keywords.forEach((kw) => {
      if (itemWords.includes(kw)) {
        matchingKeywords++;
      }
    });

    if (matchingKeywords > 0) {
      score += Math.min(matchingKeywords * 15, 45);
      matchReasons.push(`${matchingKeywords} keyword(s) match`);
    }

    return {
      item,
      score,
      matchReasons
    };
  });

  // Filter out low scores and sort descending
  return scoredItems
    .filter((entry) => entry.score >= 45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

module.exports = { findSimilarItems };
