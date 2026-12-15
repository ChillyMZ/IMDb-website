"use client";
import {useState} from 'react';
// Thumbnails use Open Library's medium cover (~10KB) instead of the large one (~50KB); only the book page header asks for large.
export const thumb=(url:string)=>url.replace(/^(https:\/\/covers\.openlibrary\.org\/b\/id\/\d+)-L\.jpg/,'$1-M.jpg');
export default function BookArt({book,large=false}:{book:{title:string;author:string;cover?:string};large?:boolean}){const [failed,setFailed]=useState('');return book.cover&&failed!==book.cover?<img src={large?book.cover:thumb(book.cover)} alt={`Cover of ${book.title} by ${book.author}`} width={600} height={900} loading="lazy" decoding="async" onError={()=>setFailed(book.cover||'')}/>:<div className="book-type-card"><small>CHILLYMZ / BOOKS</small><strong>{book.title}</strong><span>{book.author}</span></div>}
