exemplo onde a trie se destaca

objetivo
buscar por prefixo e autocomplete em grande volume de consultas

cenario
voce tem um dicionario grande e quer sugerir palavras enquanto o usuario digita

por que a trie ganha
a trie encontra prefixos em tempo proporcional ao tamanho do prefixo, sem depender do numero total de palavras
uma lista ordenada precisa achar o intervalo por busca binaria e depois varrer, o que fica mais caro com muitas sugestoes

exemplo de teste
1 monte os bancos
bun run build

2 rode prefixos em lote
bun run search a ab aca abac aba --prefix

o tempo da trie tende a ficar mais estavel conforme o dicionario cresce
