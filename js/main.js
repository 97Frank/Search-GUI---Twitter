document.addEventListener('DOMContentLoaded', function () {
    const allWordsInput = document.getElementById('all-words');
    const exactPhraseInput = document.getElementById('exact-phrase');
    const anyWordsInput = document.getElementById('any-words');
    const noneWordsInput = document.getElementById('none-words');
    const hashtagsInput = document.getElementById('hashtags');
    const fromAccountsInput = document.getElementById('from-accounts');
    const toAccountsInput = document.getElementById('to-accounts');
    const mentionAccountsInput = document.getElementById('mention-accounts');
    const sinceDateInput = document.getElementById('since-date');
    const untilDateInput = document.getElementById('until-date');
    const languageSelect = document.getElementById('language');

    const filterLinksCheckbox = document.getElementById('filter-links');
    const filterImagesCheckbox = document.getElementById('filter-images');
    const filterMediaCheckbox = document.getElementById('filter-media');
    const excludeRepliesCheckbox = document.getElementById('exclude-replies');
    const excludeRetweetsCheckbox = document.getElementById('exclude-retweets');
    const filterNativeVideoCheckbox = document.getElementById('filter-native-video');

    const minRetweetsInput = document.getElementById('min-retweets');
    const minLikesInput = document.getElementById('min-likes');
    const minRepliesInput = document.getElementById('min-replies');

    const queryStringElement = document.getElementById('query-string');
    const runSearchButton = document.getElementById('run-search');
    const saveSearchButton = document.getElementById('save-search');
    const savedSearchesList = document.getElementById('saved-searches-list');
    const savedSearchesEmpty = document.getElementById('saved-searches-empty');
    const savedSearchItemTemplate = document.getElementById('saved-search-item-template');
    const clearSavedSearchesButton = document.getElementById('clear-saved-searches');

    const dateError = document.getElementById('date-error');
    const hashtagsError = document.getElementById('hashtags-error');

    const sanitizeTerm = (str) => str.replace(/[^a-zA-Z0-9_@#:\-.,]/g, '');
    const sanitizePhrase = (str) => str.replace(/[^a-zA-Z0-9_@#:\-.,\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const splitTerms = (value) => value.trim().split(/\s+/).filter(Boolean);

    const validateHashtags = (value) => {
        if (value.trim() === '') return true;
        return splitTerms(value).every(tag => /^#?\w+$/.test(tag));
    };


    const validateDates = () => {
        if (sinceDateInput.value && untilDateInput.value) {
            return new Date(sinceDateInput.value) <= new Date(untilDateInput.value);
        }
        return true;
    };

    const updateQuery = () => {
        let queryParts = [];

        if (allWordsInput.value.trim() !== '') {
            const sanitized = sanitizePhrase(allWordsInput.value);
            if (sanitized) {
                queryParts.push(sanitized);
            }
        }

        if (exactPhraseInput.value.trim() !== '') {
            const sanitized = sanitizePhrase(exactPhraseInput.value);
            if (sanitized) {
                queryParts.push(`"${sanitized}"`);
            }
        }

        if (anyWordsInput.value.trim() !== '') {
            const terms = splitTerms(anyWordsInput.value)
                .map(word => sanitizeTerm(word))
                .filter(Boolean)
                .map(term => `"${term}"`);
            if (terms.length) {
                queryParts.push(`(${terms.join(' OR ')})`);
            }
        }

        if (noneWordsInput.value.trim() !== '') {
            const exclusions = splitTerms(noneWordsInput.value)
                .map(word => sanitizeTerm(word))
                .filter(Boolean)
                .map(term => `-${term}`);
            if (exclusions.length) {
                queryParts.push(exclusions.join(' '));
            }
        }

        if (hashtagsInput.value.trim() !== '' && validateHashtags(hashtagsInput.value.trim())) {
            const tags = splitTerms(hashtagsInput.value).map(tag => {
                const normalized = tag.startsWith('#') ? tag.slice(1) : tag;
                const cleanTag = sanitizeTerm(normalized);
                return cleanTag ? `#${cleanTag}` : null;
            }).filter(Boolean);
            if (tags.length) {
                queryParts.push(tags.join(' '));
            }
            hashtagsError.textContent = '';
        } else if (hashtagsInput.value.trim() !== '') {
            hashtagsError.textContent = 'Invalid hashtag format';
        }

        if (fromAccountsInput.value.trim() !== '') {
            const accounts = splitTerms(fromAccountsInput.value)
                .map(u => sanitizeTerm(u.replace('@', '')))
                .filter(Boolean)
                .map(account => `from:${account}`);
            if (accounts.length) {
                queryParts.push(`(${accounts.join(' OR ')})`);
            }
        }

        if (toAccountsInput.value.trim() !== '') {
            const accounts = splitTerms(toAccountsInput.value)
                .map(u => sanitizeTerm(u.replace('@', '')))
                .filter(Boolean)
                .map(account => `to:${account}`);
            if (accounts.length) {
                queryParts.push(`(${accounts.join(' OR ')})`);
            }
        }

        if (mentionAccountsInput.value.trim() !== '') {
            const accounts = splitTerms(mentionAccountsInput.value)
                .map(u => sanitizeTerm(u.replace('@', '')))
                .filter(Boolean)
                .map(account => `@${account}`);
            if (accounts.length) {
                queryParts.push(`(${accounts.join(' OR ')})`);
            }
        }

        if (sinceDateInput.value !== '') queryParts.push(`since:${sinceDateInput.value}`);
        if (untilDateInput.value !== '') queryParts.push(`until:${untilDateInput.value}`);

        if (!validateDates()) dateError.textContent = 'Until date must be after since date';
        else dateError.textContent = '';

        if (languageSelect.value !== '') queryParts.push(`lang:${languageSelect.value}`);

        if (filterLinksCheckbox.checked) queryParts.push('filter:links');
        if (filterImagesCheckbox.checked) queryParts.push('filter:images');
        if (filterMediaCheckbox.checked) queryParts.push('filter:media');
        if (filterNativeVideoCheckbox.checked) queryParts.push('filter:native_video');
        if (excludeRepliesCheckbox.checked) queryParts.push('-filter:replies');
        if (excludeRetweetsCheckbox.checked) queryParts.push('-filter:retweets');

        if (minRetweetsInput.value && parseInt(minRetweetsInput.value, 10) > 0) {
            queryParts.push(`min_retweets:${minRetweetsInput.value}`);
        }
        if (minLikesInput.value && parseInt(minLikesInput.value, 10) > 0) {
            queryParts.push(`min_faves:${minLikesInput.value}`);
        }
        if (minRepliesInput.value && parseInt(minRepliesInput.value, 10) > 0) {
            queryParts.push(`min_replies:${minRepliesInput.value}`);
        }

        queryStringElement.textContent = queryParts.join(' ');
    };

    const getSavedSearches = () => JSON.parse(localStorage.getItem('savedSearches')) || {};
    const setSavedSearches = (searches) => localStorage.setItem('savedSearches', JSON.stringify(searches));

    const renderSavedSearches = () => {
        const savedSearches = getSavedSearches();
        const entries = Object.entries(savedSearches).sort((a, b) => parseInt(b[0], 10) - parseInt(a[0], 10));

        savedSearchesList.innerHTML = '';

        if (entries.length === 0) {
            savedSearchesEmpty.style.display = 'block';
            clearSavedSearchesButton.disabled = true;
            return;
        }

        savedSearchesEmpty.style.display = 'none';
        clearSavedSearchesButton.disabled = false;

        const fragment = document.createDocumentFragment();

        entries.forEach(([id, { name, params }]) => {
            const listItem = savedSearchItemTemplate
                ? savedSearchItemTemplate.content.firstElementChild.cloneNode(true)
                : document.createElement('li');

            const nameButton = listItem.querySelector('.saved-search-name') || document.createElement('button');
            const deleteButton = listItem.querySelector('.delete-saved-search') || document.createElement('button');

            nameButton.type = 'button';
            nameButton.classList.add('saved-search-name');
            nameButton.textContent = name;

            deleteButton.type = 'button';
            deleteButton.classList.add('delete-saved-search');
            deleteButton.setAttribute('aria-label', 'Delete saved search');
            deleteButton.textContent = '×';

            if (!listItem.classList.contains('saved-search-item')) {
                listItem.classList.add('saved-search-item');
                listItem.appendChild(nameButton);
                listItem.appendChild(deleteButton);
            }

            const handleLoad = () => {
                loadSearchParameters(params);
                nameButton.focus();
            };

            nameButton.addEventListener('click', (event) => {
                event.stopPropagation();
                handleLoad();
            });

            listItem.addEventListener('click', (event) => {
                if (event.target === deleteButton || event.target.closest('.delete-saved-search')) {
                    return;
                }
                handleLoad();
            });

            deleteButton.addEventListener('click', (event) => {
                event.stopPropagation();
                const shouldDelete = confirm(`Delete "${name}"?`);
                if (!shouldDelete) return;

                const updatedSearches = getSavedSearches();
                delete updatedSearches[id];
                setSavedSearches(updatedSearches);
                renderSavedSearches();
            });

            fragment.appendChild(listItem);
        });

        savedSearchesList.appendChild(fragment);
    };

    const saveCurrentSearch = () => {
        const queryString = queryStringElement.textContent.trim();
        if (!queryString) {
            alert('Add at least one filter or keyword before saving your search.');
            return;
        }

        const queryId = Date.now().toString();
        const defaultName = queryString.substring(0, 50) || `Search-${queryId}`;
        const queryName = prompt('Enter a name for your search:', defaultName)?.trim() || defaultName;

        const searchParameters = {
            id: queryId,
            allWords: allWordsInput.value.trim(),
            exactPhrase: exactPhraseInput.value.trim(),
            anyWords: anyWordsInput.value.trim(),
            noneWords: noneWordsInput.value.trim(),
            hashtags: hashtagsInput.value.trim(),
            fromAccounts: fromAccountsInput.value.trim(),
            toAccounts: toAccountsInput.value.trim(),
            mentionAccounts: mentionAccountsInput.value.trim(),
            sinceDate: sinceDateInput.value,
            untilDate: untilDateInput.value,
            language: languageSelect.value,
            filters: {
                filterLinks: filterLinksCheckbox.checked,
                filterImages: filterImagesCheckbox.checked,
                filterMedia: filterMediaCheckbox.checked,
                filterNativeVideo: filterNativeVideoCheckbox.checked,
                excludeReplies: excludeRepliesCheckbox.checked,
                excludeRetweets: excludeRetweetsCheckbox.checked
            },
            engagement: {
                minRetweets: minRetweetsInput.value,
                minLikes: minLikesInput.value,
                minReplies: minRepliesInput.value
            }
        };

        const savedSearches = getSavedSearches();
        savedSearches[queryId] = { name: queryName, params: searchParameters };
        setSavedSearches(savedSearches);
        alert(`Search "${queryName}" saved successfully!`);
        renderSavedSearches();
    };

    const loadSearchParameters = (params) => {
        allWordsInput.value = params.allWords || '';
        exactPhraseInput.value = params.exactPhrase || '';
        anyWordsInput.value = params.anyWords || '';
        noneWordsInput.value = params.noneWords || '';
        hashtagsInput.value = params.hashtags || '';
        fromAccountsInput.value = params.fromAccounts || '';
        toAccountsInput.value = params.toAccounts || '';
        mentionAccountsInput.value = params.mentionAccounts || '';
        sinceDateInput.value = params.sinceDate || '';
        untilDateInput.value = params.untilDate || '';
        languageSelect.value = params.language || '';

        filterLinksCheckbox.checked = params.filters?.filterLinks || false;
        filterImagesCheckbox.checked = params.filters?.filterImages || false;
        filterMediaCheckbox.checked = params.filters?.filterMedia || false;
        filterNativeVideoCheckbox.checked = params.filters?.filterNativeVideo || false;
        excludeRepliesCheckbox.checked = params.filters?.excludeReplies || false;
        excludeRetweetsCheckbox.checked = params.filters?.excludeRetweets || false;

        minRetweetsInput.value = params.engagement?.minRetweets || '';
        minLikesInput.value = params.engagement?.minLikes || '';
        minRepliesInput.value = params.engagement?.minReplies || '';

        updateQuery();
    };

    const inputElements = [
        allWordsInput, exactPhraseInput, anyWordsInput, noneWordsInput, hashtagsInput,
        fromAccountsInput, toAccountsInput, mentionAccountsInput,
        sinceDateInput, untilDateInput, languageSelect,
        filterLinksCheckbox, filterImagesCheckbox, filterMediaCheckbox,
        excludeRepliesCheckbox, excludeRetweetsCheckbox, filterNativeVideoCheckbox,
        minRetweetsInput, minLikesInput, minRepliesInput
    ];

    inputElements.forEach(el => {
        el.addEventListener('input', updateQuery);
        el.addEventListener('change', updateQuery);
    });

    runSearchButton.addEventListener('click', () => {
        const query = encodeURIComponent(queryStringElement.textContent);
        const twitterSearchURL = `https://twitter.com/search?q=${query}&src=typed_query&f=live`;
        window.open(twitterSearchURL, '_blank');
    });

    saveSearchButton.addEventListener('click', saveCurrentSearch);

    clearSavedSearchesButton.addEventListener('click', () => {
        const savedSearches = getSavedSearches();
        if (Object.keys(savedSearches).length === 0) return;

        const shouldClear = confirm('Clear all saved searches?');
        if (!shouldClear) return;

        localStorage.removeItem('savedSearches');
        renderSavedSearches();
    });

    updateQuery();
    renderSavedSearches();
});
