'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import ClientGuard from '@/components/ClientGuard';
import { apiClient } from '@/lib/api/client';
import {
  UserGroupIcon,
  UserPlusIcon,
  MagnifyingGlassIcon,
  CheckIcon,
  XMarkIcon,
  UserIcon,
} from '@heroicons/react/24/outline';

interface Friend {
  _id: string;
  name: string;
  email: string;
  level: number;
  xp: number;
}

interface FriendRequest {
  _id: string;
  name: string;
  email: string;
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestMessage, setRequestMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchFriendsData();
  }, []);

  const fetchFriendsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [friendsRes, pendingRes, sentRes] = await Promise.all([
        apiClient.getFriends(),
        apiClient.getPendingFriendRequests(),
        apiClient.getSentFriendRequests(),
      ]);

      setFriends(friendsRes);
      setPendingRequests(pendingRes);
      setSentRequests(sentRes);
    } catch (err: any) {
      console.error('Error fetching friends data:', err);
      setError(err.response?.data?.message || 'Failed to load friends data');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchEmail.trim()) return;

    try {
      setSendingRequest(true);
      setRequestMessage(null);
      await apiClient.sendFriendRequest(searchEmail.trim());
      setRequestMessage({ type: 'success', text: 'Friend request sent successfully!' });
      setSearchEmail('');
      fetchFriendsData();
    } catch (err: any) {
      console.error('Error sending friend request:', err);
      setRequestMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send friend request'
      });
    } finally {
      setSendingRequest(false);
    }
  };

  const handleAcceptRequest = async (userId: string) => {
    try {
      await apiClient.acceptFriendRequest(userId);
      fetchFriendsData();
    } catch (err: any) {
      console.error('Error accepting friend request:', err);
      setError(err.response?.data?.message || 'Failed to accept friend request');
    }
  };

  const handleDeclineRequest = async (userId: string) => {
    try {
      await apiClient.declineFriendRequest(userId);
      fetchFriendsData();
    } catch (err: any) {
      console.error('Error declining friend request:', err);
      setError(err.response?.data?.message || 'Failed to decline friend request');
    }
  };

  const handleRemoveFriend = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this friend?')) return;

    try {
      await apiClient.removeFriend(userId);
      fetchFriendsData();
    } catch (err: any) {
      console.error('Error removing friend:', err);
      setError(err.response?.data?.message || 'Failed to remove friend');
    }
  };

  if (loading) {
    return (
      <ClientGuard>
        <Sidebar>
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading friends...</p>
            </div>
          </div>
        </Sidebar>
      </ClientGuard>
    );
  }

  return (
    <ClientGuard>
      <Sidebar>
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
              <UserGroupIcon className="h-8 w-8" />
              Friends
            </h1>
            <p className="text-muted-foreground">
              Connect with friends and track each other's progress
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <Card className="border-red-500">
              <CardContent className="p-4">
                <p className="text-red-600">{error}</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => setError(null)}>
                  Dismiss
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Add Friend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlusIcon className="h-5 w-5" />
                Add Friend
              </CardTitle>
              <CardDescription>Send a friend request by entering their user ID</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendRequest} className="flex gap-2">
                <div className="relative flex-1">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Enter user ID..."
                    className="pl-10"
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={sendingRequest || !searchEmail.trim()}>
                  {sendingRequest ? 'Sending...' : 'Send Request'}
                </Button>
              </form>
              {requestMessage && (
                <p className={`mt-2 text-sm ${requestMessage.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {requestMessage.text}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Pending Requests */}
          {pendingRequests.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Pending Requests ({pendingRequests.length})</CardTitle>
                <CardDescription>Friend requests waiting for your response</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pendingRequests.map((request) => (
                    <div key={request._id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <UserIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{request.name}</p>
                          <p className="text-sm text-muted-foreground">{request.email}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleAcceptRequest(request._id)}>
                          <CheckIcon className="h-4 w-4 mr-1" />
                          Accept
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeclineRequest(request._id)}>
                          <XMarkIcon className="h-4 w-4 mr-1" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sent Requests */}
          {sentRequests.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Sent Requests ({sentRequests.length})</CardTitle>
                <CardDescription>Friend requests you've sent</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {sentRequests.map((request) => (
                    <div key={request._id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <UserIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{request.name}</p>
                          <p className="text-sm text-muted-foreground">{request.email}</p>
                        </div>
                      </div>
                      <span className="text-sm text-muted-foreground">Pending...</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Friends List */}
          <Card>
            <CardHeader>
              <CardTitle>Your Friends ({friends.length})</CardTitle>
              <CardDescription>People you're connected with</CardDescription>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <div className="text-center py-8">
                  <UserGroupIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No friends yet</p>
                  <p className="text-sm text-muted-foreground">Send a friend request to get started!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {friends.map((friend) => (
                    <div key={friend._id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-primary font-semibold">
                            {friend.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{friend.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Level {friend.level} • {friend.xp} XP
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveFriend(friend._id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </Sidebar>
    </ClientGuard>
  );
}
