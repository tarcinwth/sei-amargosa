/**
 * So o que a extensao usa do fflate. O import estatico deixa de fora do pacote
 * a parte assincrona da biblioteca, que cria worker a partir de um Blob.
 */
export { zipSync } from "fflate";
