class GitHubUserSearch {
    constructor() {
        this.apiBaseUrl = 'https://api.github.com';
        this.searchHistory = new SearchHistory();
        this.init();
    }

    init() {
        this.cacheDom();
        this.bindEvents();
        this.loadSearchHistory();
    }

    cacheDom() {
        // Elementos de entrada
        this.usernameInput = document.getElementById('username');
        this.searchBtn = document.getElementById('search-btn');
        
        // Containers de estado
        this.placeholder = document.getElementById('placeholder');
        this.userCard = document.getElementById('user-card');
        this.errorDiv = document.getElementById('error');
        this.loadingDiv = document.getElementById('loading');
        this.searchHistoryDiv = document.getElementById('search-history');
        this.historyList = document.getElementById('history-list');
        
        // Elementos do usuário
        this.avatar = document.getElementById('avatar');
        this.userName = document.getElementById('user-name');
        this.userBio = document.getElementById('user-bio');
        this.userLocation = document.getElementById('user-location').querySelector('span');
        this.userBlog = document.getElementById('user-blog').querySelector('a');
        this.userTwitter = document.getElementById('user-twitter').querySelector('a');
        this.userJoinDate = document.getElementById('user-join-date');
        
        // Estatísticas
        this.reposCount = document.getElementById('repos-count');
        this.followersCount = document.getElementById('followers-count');
        this.followingCount = document.getElementById('following-count');
        
        // Lista de repositórios
        this.repoList = document.getElementById('repo-list');
        
        // Mensagem de erro
        this.errorMessage = document.getElementById('error-message');
    }

    bindEvents() {
        this.searchBtn.addEventListener('click', () => this.searchUser());
        this.usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.searchUser();
            }
        });
        
        // Busca automática ao digitar (com debounce)
        let timeout;
        this.usernameInput.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                if (e.target.value.length > 2) {
                    //implementar busca automática
                }
            }, 500);
        });
    }

    async searchUser() {
        const username = this.usernameInput.value.trim();
        
        if (!username) {
            this.showError('Por favor, digite um nome de usuário');
            return;
        }-

        this.showLoading(true);
        this.hideError();
        this.hideUserCard();
        this.hidePlaceholder();

        try {
            const [userData, reposData] = await Promise.all([
                this.fetchUserData(username),
                this.fetchUserRepos(username)
            ]);

            this.displayUserData(userData);
            this.displayRepos(reposData);
            this.showUserCard();
            
            // Adicionar ao histórico
            this.searchHistory.addSearch(username);
            this.loadSearchHistory();

        } catch (error) {
            this.handleError(error);
        } finally {
            this.showLoading(false);
        }
    }

    async fetchUserData(username) {
        const response = await fetch(`${this.apiBaseUrl}/users/${username}`);
        
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Usuário não encontrado');
            }
            throw new Error('Erro ao buscar usuário');
        }

        return await response.json();
    }

    async fetchUserRepos(username) {
        const response = await fetch(
            `${this.apiBaseUrl}/users/${username}/repos?sort=updated&per_page=6`
        );
        
        if (!response.ok) {
            throw new Error('Erro ao buscar repositórios');
        }

        return await response.json();
    }

    displayUserData(userData) {
        // Avatar
        this.avatar.src = userData.avatar_url;
        this.avatar.alt = `Avatar de ${userData.login}`;
        
        // Nome e username
        this.userName.textContent = userData.name || userData.login;
        if (userData.name && userData.login !== userData.name) {
            this.userName.innerHTML += ` <span class="text-gray-500 font-normal">(@${userData.login})</span>`;
        }
        
        // Biografia
        this.userBio.textContent = userData.bio || 'Este usuário não possui uma biografia.';
        this.userBio.className = userData.bio ? 'text-gray-600 mb-3' : 'text-gray-400 italic mb-3';
        
        // Localização
        if (userData.location) {
            this.userLocation.textContent = userData.location;
            this.userLocation.parentElement.classList.remove('hidden');
        } else {
            this.userLocation.parentElement.classList.add('hidden');
        }
        
        // Blog/Site
        if (userData.blog) {
            const blogUrl = userData.blog.startsWith('http') ? userData.blog : `https://${userData.blog}`;
            this.userBlog.href = blogUrl;
            this.userBlog.textContent = userData.blog;
            this.userBlog.parentElement.classList.remove('hidden');
        } else {
            this.userBlog.parentElement.classList.add('hidden');
        }
        
        // Twitter
        if (userData.twitter_username) {
            this.userTwitter.href = `https://twitter.com/${userData.twitter_username}`;
            this.userTwitter.textContent = `@${userData.twitter_username}`;
            this.userTwitter.parentElement.classList.remove('hidden');
        } else {
            this.userTwitter.parentElement.classList.add('hidden');
        }
        
        // Data de criação da conta
        if (userData.created_at) {
            const joinDate = new Date(userData.created_at);
            this.userJoinDate.textContent = `No GitHub desde ${joinDate.toLocaleDateString('pt-BR')}`;
        }
        
        // Estatísticas
        this.reposCount.textContent = userData.public_repos?.toLocaleString() || '0';
        this.followersCount.textContent = userData.followers?.toLocaleString() || '0';
        this.followingCount.textContent = userData.following?.toLocaleString() || '0';
    }

    displayRepos(reposData) {
        this.repoList.innerHTML = '';

        if (!reposData || reposData.length === 0) {
            this.repoList.innerHTML = `
                <div class="bg-gray-50 rounded-lg p-4 text-center text-gray-500">
                    <i class="fas fa-inbox mb-2 text-2xl"></i>
                    <p>Nenhum repositório público encontrado</p>
                </div>
            `;
            return;
        }

        reposData.forEach(repo => {
            const repoItem = document.createElement('div');
            repoItem.className = 'bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-blue-300 transition-all';
            
            repoItem.innerHTML = `
                <div class="flex justify-between items-start mb-2">
                    <div>
                        <a href="${repo.html_url}" target="_blank" class="font-semibold text-blue-600 hover:underline text-lg">
                            ${repo.name}
                        </a>
                        ${repo.fork ? '<span class="ml-2 bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">Fork</span>' : ''}
                    </div>
                    <div class="flex items-center gap-3 text-sm text-gray-500">
                        ${repo.stargazers_count ? `
                            <span class="flex items-center">
                                <i class="fas fa-star text-yellow-500 mr-1"></i> ${repo.stargazers_count}
                            </span>
                        ` : ''}
                        ${repo.forks_count ? `
                            <span class="flex items-center">
                                <i class="fas fa-code-branch text-gray-500 mr-1"></i> ${repo.forks_count}
                            </span>
                        ` : ''}
                    </div>
                </div>
                <p class="text-gray-600 mb-3">${repo.description || 'Sem descrição'}</p>
                <div class="flex flex-wrap gap-3 text-sm text-gray-500">
                    ${repo.language ? `
                        <span class="flex items-center">
                            <span class="w-3 h-3 rounded-full bg-blue-500 mr-1"></span>
                            ${repo.language}
                        </span>
                    ` : ''}
                    ${repo.updated_at ? `
                        <span class="flex items-center">
                            <i class="far fa-clock mr-1"></i>
                            Atualizado em ${new Date(repo.updated_at).toLocaleDateString('pt-BR')}
                        </span>
                    ` : ''}
                    ${repo.size ? `
                        <span class="flex items-center">
                            <i class="fas fa-database mr-1"></i>
                            ${(repo.size / 1024).toFixed(1)} MB
                        </span>
                    ` : ''}
                </div>
            `;

            this.repoList.appendChild(repoItem);
        });
    }

    showLoading(show) {
        if (show) {
            this.loadingDiv.classList.remove('hidden');
            this.searchBtn.disabled = true;
            this.searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Buscando...';
            this.searchBtn.classList.remove('from-blue-500', 'to-purple-600');
            this.searchBtn.classList.add('from-gray-400', 'to-gray-500');
        } else {
            this.loadingDiv.classList.add('hidden');
            this.searchBtn.disabled = false;
            this.searchBtn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            this.searchBtn.classList.remove('from-gray-400', 'to-gray-500');
            this.searchBtn.classList.add('from-blue-500', 'to-purple-600');
        }
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorDiv.classList.remove('hidden');
    }

    hideError() {
        this.errorDiv.classList.add('hidden');
    }

    showUserCard() {
        this.userCard.classList.remove('hidden');
    }

    hideUserCard() {
        this.userCard.classList.add('hidden');
    }

    hidePlaceholder() {
        this.placeholder.classList.add('hidden');
    }

    handleError(error) {
        console.error('Erro:', error);
        this.showError(error.message || 'Erro desconhecido ao buscar usuário');
    }

    loadSearchHistory() {
        const history = this.searchHistory.getHistory();
        
        if (history.length === 0) {
            this.searchHistoryDiv.classList.add('hidden');
            return;
        }
        
        this.searchHistoryDiv.classList.remove('hidden');
        this.historyList.innerHTML = '';
        
        history.forEach(username => {
            const historyItem = document.createElement('button');
            historyItem.className = 'bg-white border border-gray-300 text-gray-700 px-3 py-1 rounded-full text-sm hover:bg-gray-50 transition-colors';
            historyItem.textContent = username;
            historyItem.addEventListener('click', () => {
                this.usernameInput.value = username;
                this.searchUser();
            });
            
            this.historyList.appendChild(historyItem);
        });
    }
}

class SearchHistory {
    constructor() {
        this.storageKey = 'github_search_history';
        this.history = JSON.parse(localStorage.getItem(this.storageKey)) || [];
    }

    addSearch(username) {
        // Evitar duplicatas
        this.history = this.history.filter(item => item.toLowerCase() !== username.toLowerCase());
        this.history.unshift(username);
        
        // Manter apenas as últimas 5 buscas
        this.history = this.history.slice(0, 5);
        
        localStorage.setItem(this.storageKey, JSON.stringify(this.history));
    }

    getHistory() {
        return this.history;
    }
}

// Inicializar a aplicação quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    new GitHubUserSearch();
});