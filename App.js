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
    accessibilityRole="button"
    accessibilityLabel={`View details for ${meal.strMeal}`}
  >
    <Image source={{ uri: meal.strMealThumb }} style={styles.thumbnail} />
    <View style={styles.cardTextContainer}>
      <Text style={styles.recipeTitle}>{meal.strMeal}</Text>
      <Text style={styles.recipeMeta}>{meal.strArea || 'Unknown area'}</Text>
      <Text style={styles.recipeMeta}>{meal.strCategory || 'Unknown category'}</Text>
    </View>
  </TouchableOpacity>
);

const DetailsModal = ({ meal, onClose }) => {
  const openYoutube = useCallback(async () => {
    if (!meal?.strYoutube) {
      return;
    }

    const canOpen = await Linking.canOpenURL(meal.strYoutube);

    if (canOpen) {
      Linking.openURL(meal.strYoutube);
    }
  }, [meal]);

  if (!meal) {
    return null;
  }

  const ingredients = parseIngredients(meal);

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.detailsContainer} onPress={(event) => event.stopPropagation()}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Image source={{ uri: meal.strMealThumb }} style={styles.detailsImage} />
            <Text style={styles.detailsHeading}>{meal.strMeal}</Text>

            <Text style={styles.detailsSubheading}>Ingredients</Text>
            {ingredients.map((ingredient) => (
              <Text key={ingredient} style={styles.detailsText}>
                • {ingredient}
              </Text>
            ))}

            <Text style={styles.detailsSubheading}>Instructions</Text>
            <Text style={styles.detailsText}>{meal.strInstructions}</Text>

            {meal.strYoutube ? (
              <TouchableOpacity onPress={openYoutube} style={styles.videoLink}>
                <Text style={styles.videoLinkText}>Watch on YouTube</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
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
      setRecipes([]);
      setSelectedMeal(null);
      setError('Please enter a recipe keyword.');
      return;
    }

    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/search.php?s=${encodeURIComponent(trimmedTerm)}`,
      );

      if (!response.ok) {
        throw new Error('Failed to load recipes from TheMealDB API.');
      }

      const data = await response.json();
      const meals = data.meals ?? [];

      if (!meals.length) {
        setError(`No recipes found for "${trimmedTerm}".`);
      }

      setRecipes(meals);
      setSelectedMeal(null);
      setLastSearch(trimmedTerm);
    } catch (fetchError) {
      setError(fetchError.message);
      setRecipes([]);
      setSelectedMeal(null);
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

      if (!response.ok) {
        throw new Error('Failed to load a random recipe.');
      }

      const data = await response.json();
      const meals = data.meals ?? [];
      setRecipes(meals);
      setSelectedMeal(meals[0] ?? null);
      setLastSearch('random');
    } catch (fetchError) {
      setError(fetchError.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecipes(DEFAULT_QUERY);
  }, [fetchRecipes]);

  const listEmptyMessage = useMemo(() => {
    if (isLoading || isRefreshing) {
      return '';
    }

    return error || 'No recipes found. Try another search term.';
  }, [error, isLoading, isRefreshing]);

  const onRefresh = useCallback(() => {
    if (lastSearch === 'random') {
      fetchRandomRecipe();
      return;
    }

    fetchRecipes(lastSearch, true);
  }, [fetchRandomRecipe, fetchRecipes, lastSearch]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <Text style={styles.heading}>Meal Finder</Text>
      <Text style={styles.subheading}>Search TheMealDB for recipe inspiration</Text>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search by meal name"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => fetchRecipes(query)}
        />
        <TouchableOpacity style={styles.searchButton} onPress={() => fetchRecipes(query)}>
          <Text style={styles.searchButtonText}>Find</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.secondaryButton} onPress={fetchRandomRecipe}>
          <Text style={styles.secondaryButtonText}>Surprise me</Text>
        </TouchableOpacity>
        {!!error && (
          <TouchableOpacity style={styles.secondaryButton} onPress={() => fetchRecipes(query || DEFAULT_QUERY)}>
            <Text style={styles.secondaryButtonText}>Retry</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? <ActivityIndicator size="large" style={styles.loader} /> : null}

      <FlatList
        data={recipes}
        keyExtractor={(item) => item.idMeal}
        renderItem={({ item }) => <RecipeCard meal={item} onSelect={setSelectedMeal} />}
        ListEmptyComponent={listEmptyMessage ? <Text style={styles.emptyText}>{listEmptyMessage}</Text> : null}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
      />

      <DetailsModal meal={selectedMeal} onClose={() => setSelectedMeal(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7fb',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  heading: {
    fontSize: 30,
    fontWeight: '700',
    color: '#1e293b',
  },
  subheading: {
    marginTop: 4,
    marginBottom: 16,
    fontSize: 14,
    color: '#475569',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 10,
  },
  searchButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  secondaryButton: {
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  loader: {
    marginVertical: 16,
  },
  listContent: {
    paddingBottom: 12,
    flexGrow: 1,
  },
  emptyText: {
    color: '#64748b',
    textAlign: 'center',
    marginTop: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  thumbnail: {
    width: 100,
    height: 100,
  },
  cardTextContainer: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  recipeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  recipeMeta: {
    fontSize: 13,
    color: '#334155',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  detailsContainer: {
    maxHeight: '88%',
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
  },
  detailsImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 12,
  },
  detailsHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  detailsSubheading: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
    color: '#1e293b',
  },
  detailsText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#334155',
  },
  videoLink: {
    marginTop: 12,
    marginBottom: 4,
  },
  videoLinkText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  closeButton: {
    marginTop: 14,
    alignSelf: 'flex-end',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#0f172a',
    fontWeight: '600',
  },
});
