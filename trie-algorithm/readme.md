trie vs busca binaria em dicionario

este projeto compara duas estruturas de busca em um dicionario pt br. a trie e uma arvore por prefixo. o banco binario e uma lista ordenada usada com busca binaria. o foco e ver tempo de montagem e tempo de pesquisa.

normalizacao das palavras
converte para lowercase, mantem acentos, remove caracteres invalidos e ignora palavras muito curtas. isso deixa as buscas mais consistentes.

como usar
instale dependencias com bun install ou npm install

montar os bancos em disco
bun run build

buscar uma palavra
bun run search abacate

buscar prefixo
bun run search aba --prefix

arquivos gerados em data
trie.bin
binary.bin
