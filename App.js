import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';
const DEFAULT_QUERY = 'chicken';

// Helper to extract ingredients and measures into a clean list
const parseIngredients = (meal) => {
  const ingredients = [];
  for (let index = 1; index <= 20; index += 1) {
    const ingredient = meal[`strIngredient${index}`]?.trim();
    const measure = meal[`strMeasure${index}`]?.trim();
    if (ingredient) {
      ingredients.push(measure ? `${measure} ${ingredient}` : ingredient);
    }
  }
  return ingredients;
};

const RecipeCard = ({ meal, onSelect }) => (
  <TouchableOpacity
    style={styles.card}
    onPress={() => onSelect(meal)}
    activeOpacity={0.7}
  >
    <Image source={{ uri: meal.strMealThumb }} style={styles.thumbnail} />
    <View style={styles.cardTextContainer}>
      <Text style={styles.recipeTitle} numberOfLines={1}>{meal.strMeal}</Text>
      <Text style={styles.recipeMeta}>{meal.strArea || 'International'}</Text>
      <View style={styles.categoryBadge}>
        <Text style={styles.categoryText}>{meal.strCategory}</Text>
      </View>
    </View>
  </TouchableOpacity>
);

const DetailsModal = ({ meal, onClose }) => {
  const openYoutube = useCallback(async () => {
    if (!meal?.strYoutube) return;
    const canOpen = await Linking.canOpenURL(meal.strYoutube);
    if (canOpen) Linking.openURL(meal.strYoutube);
  }, [meal]);

  if (!meal) return null;
  const ingredients = parseIngredients(meal);

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.detailsContainer}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Image source={{ uri: meal.strMealThumb }} style={styles.detailsImage} />
            <Text style={styles.detailsHeading}>{meal.strMeal}</Text>

            <Text style={styles.detailsSubheading}>Ingredients</Text>
            {ingredients.map((item, index) => (
              // FIX: Using index + item ensures unique keys even with duplicate ingredients
              <Text key={`${item}-${index}`} style={styles.detailsText}>
                • {item}
              </Text>
            ))}

            <Text style={styles.detailsSubheading}>Instructions</Text>
            <Text style={styles.detailsText}>{meal.strInstructions}</Text>

            {meal.strYoutube ? (
              <TouchableOpacity onPress={openYoutube} style={styles.videoButton}>
                <Text style={styles.videoButtonText}>Watch on YouTube</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default function App() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [recipes, setRecipes] = useState([]);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastSearch, setLastSearch] = useState(DEFAULT_QUERY);

  const fetchRecipes = useCallback(async (searchTerm, refresh = false) => {
    const trimmedTerm = searchTerm.trim();
    if (!trimmedTerm) {
      setError('Please enter a keyword.');
      return;
    }

    refresh ? setIsRefreshing(true) : setIsLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/search.php?s=${encodeURIComponent(trimmedTerm)}`
      );
      const data = await response.json();
      
      // Safety check: API returns null if nothing is found
      const meals = data.meals || [];
      if (meals.length === 0) {
        setError(`No results for "${trimmedTerm}"`);
      }
      
      setRecipes(meals);
      setLastSearch(trimmedTerm);
    } catch (err) {
      console.error('Error fetching recipes:', err);
      setError(err instanceof Error ? err.message : 'Check your internet connection.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const fetchRandomRecipe = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/random.php`);
      const data = await response.json();
      const meals = data.meals || [];
      setRecipes(meals);
      setSelectedMeal(meals[0] || null);
      setLastSearch('random');
    } catch (err) {
      console.error('Error fetching random recipe:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch random recipe.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipes(DEFAULT_QUERY);
  }, [fetchRecipes]);

  const onRefresh = () => {
    lastSearch === 'random' ? fetchRandomRecipe() : fetchRecipes(lastSearch, true);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.heading}>Meal Finder</Text>
        <Text style={styles.subheading}>Find your next favorite recipe</Text>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search recipes..."
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => fetchRecipes(query)}
        />
        <TouchableOpacity style={styles.searchButton} onPress={() => fetchRecipes(query)}>
          <Text style={styles.searchButtonText}>Search</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.randomButton} onPress={fetchRandomRecipe}>
        <Text style={styles.randomButtonText}>🎲 Surprise Me</Text>
      </TouchableOpacity>

      {isLoading && <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 20 }} />}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FlatList
        data={recipes}
        keyExtractor={(item) => item.idMeal}
        renderItem={({ item }) => <RecipeCard meal={item} onSelect={setSelectedMeal} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
      />

      <DetailsModal meal={selectedMeal} onClose={() => setSelectedMeal(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { paddingHorizontal: 20, paddingTop: 20, marginBottom: 15 },
  heading: { fontSize: 28, fontWeight: '800', color: '#0f172a' },
  subheading: { fontSize: 14, color: '#64748b', marginTop: 4 },
  searchRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 10 },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontSize: 16,
  },
  searchButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    marginLeft: 10,
  },
  searchButtonText: { color: '#fff', fontWeight: '700' },
  randomButton: {
    marginHorizontal: 20,
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    marginBottom: 15,
  },
  randomButtonText: { fontWeight: '600', color: '#475569' },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    flexDirection: 'row',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  thumbnail: { width: 110, height: 110, borderTopLeftRadius: 16, borderBottomLeftRadius: 16 },
  cardTextContainer: { flex: 1, padding: 12, justifyContent: 'center' },
  recipeTitle: { fontSize: 17, fontWeight: '700', color: '#1e293b' },
  recipeMeta: { fontSize: 13, color: '#64748b', marginTop: 2 },
  categoryBadge: {
    backgroundColor: '#eff6ff',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 8,
  },
  categoryText: { color: '#2563eb', fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  detailsContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  detailsImage: { width: '100%', height: 220, borderRadius: 16, marginBottom: 15 },
  detailsHeading: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
  detailsSubheading: { fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 10, color: '#1e293b' },
  detailsText: { fontSize: 15, lineHeight: 24, color: '#475569' },
  videoButton: {
    backgroundColor: '#ef4444',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 25,
  },
  videoButtonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  closeButton: { marginTop: 15, alignItems: 'center', padding: 10 },
  closeButtonText: { color: '#64748b', fontWeight: '600' },
  errorText: { color: '#ef4444', textAlign: 'center', marginVertical: 10, fontWeight: '600' },
});